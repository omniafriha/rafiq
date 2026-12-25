import { useSyncExternalStore } from 'react';
import { audioUrl, ReciterKey } from './hifz';

/*
 * Offline recitation: per-ayah MP3 files kept on this phone (Cache Storage), straight from the audio source.
 * Nothing here touches the app's own data (rafiq.v1). Only the list of saved files and their sizes is
 * mirrored in localStorage, and the cache itself is always the truth (see loadSaved).
 */
export const AUDIO_CACHE = 'rafiq-audio-v1';
const INDEX_KEY = 'rafiq.audio.v1';
const PARALLEL = 4;
const TRIES = 3;
const TIMEOUT = 60_000;

export type JobStatus = 'running' | 'waiting' | 'full' | 'failed';
export interface Job { reciter: ReciterKey; s: number; from: number; to: number; total: number; done: number; bytes: number; status: JobStatus }
interface AudioState { ready: boolean; saved: Record<string, number>; job: Job | null } // saved: file url -> bytes

let st: AudioState = { ready: false, saved: {}, job: null };
const listeners = new Set<() => void>();
function set(patch: Partial<AudioState>) { st = { ...st, ...patch }; listeners.forEach(l => l()); }
export const audioState = () => st;
export function useAudioState(): AudioState {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => st);
}
export const offlineAudioSupported = () => typeof caches !== 'undefined';

function writeIndex() {
  try { localStorage.setItem(INDEX_KEY, JSON.stringify(st.saved)); } catch { /* storage full: rebuilt from the cache next time */ }
}

/** Reads what is really in the cache. Files the phone removed on its own disappear from the list. */
export async function loadSaved(): Promise<void> {
  if (!offlineAudioSupported()) return;
  let sizes: Record<string, number> = {};
  try { sizes = JSON.parse(localStorage.getItem(INDEX_KEY) ?? '{}') ?? {}; } catch { /* rebuilt below */ }
  try {
    const cache = await caches.open(AUDIO_CACHE);
    const saved: Record<string, number> = {};
    for (const req of await cache.keys()) {
      saved[req.url] = sizes[req.url] ?? (await (await cache.match(req))!.blob()).size;
    }
    set({ saved: { ...saved, ...st.saved }, ready: true });
    writeIndex();
  } catch { set({ ready: true }); }
}

// ---------- counting ----------
export interface RangeInfo { total: number; done: number; bytes: number }
export function rangeInfo(saved: Record<string, number>, r: ReciterKey, s: number, from: number, to: number): RangeInfo {
  let done = 0, bytes = 0;
  for (let a = from; a <= to; a++) { const b = saved[audioUrl(r, s, a)]; if (b) { done++; bytes += b; } }
  return { total: to - from + 1, done, bytes };
}

/** How many letters an ayah has, without marks: its recitation length (and file size) follows this closely. */
export const letters = (t: string) => (t.match(/[\u0621-\u064A\u0671]/g) ?? []).length;

/** Bytes per letter before anything is downloaded (Alafasy, 128 kbps): his al-Baqarah is about 2h06m, so about 121 MB. */
const ALAFASY_RATE = 4700;
/** Bytes per letter: from her own downloads once there are enough, so the estimate gets better with use. */
export function bytesPerLetter(saved: Record<string, number>, r: ReciterKey, lettersOf: (s: number, a: number) => number): number | null {
  let bytes = 0, n = 0, files = 0;
  for (const [url, b] of Object.entries(saved)) {
    const m = url.match(/\/([^/]+)\/(\d{3})(\d{3})\.mp3$/);
    if (!m || m[1] !== r) continue;
    bytes += b; n += lettersOf(+m[2], +m[3]); files++;
  }
  if (files >= 20 && n) return bytes / n;
  return r === 'Alafasy_128kbps' ? ALAFASY_RATE : null;
}

// ---------- downloading ----------
let run = 0; // bumping it stops the current workers
let active: Promise<unknown> = Promise.resolve();
let abort: AbortController | null = null;
let retry: ReturnType<typeof setTimeout> | undefined;
let lock: { release(): Promise<void> } | null = null;

async function keepAwake(on: boolean) {
  try {
    if (!on) { const l = lock; lock = null; await l?.release(); return; }
    const l = await (navigator as any).wakeLock?.request('screen');
    if (st.job?.status === 'running') lock = l ?? null; else await l?.release();
  } catch { /* not supported, or low power mode */ }
}

class Permanent extends Error {}
async function getFile(url: string, signal: AbortSignal): Promise<Blob> {
  const own = new AbortController();
  const stop = () => own.abort();
  signal.addEventListener('abort', stop);
  const timer = setTimeout(stop, TIMEOUT);
  try {
    if (signal.aborted) own.abort();
    const res = await fetch(url, { signal: own.signal });
    if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) throw new Permanent(String(res.status));
    if (!res.ok) throw new Error(String(res.status));
    // A hotel or airport login page can answer instead of the file: never save that as recitation.
    if (/text|html|json/i.test(res.headers.get('content-type') ?? '')) throw new Error('not audio');
    const blob = await res.blob();
    if (blob.size < 500) throw new Error('empty file');
    return blob;
  } finally { clearTimeout(timer); signal.removeEventListener('abort', stop); }
}

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const isQuota = (e: unknown) => (e as any)?.name === 'QuotaExceededError';

/** Saves ayat [from..to] of a surah. Files already saved are skipped, so it continues where it stopped. */
export async function download(reciter: ReciterKey, s: number, from: number, to: number): Promise<boolean> {
  if (!offlineAudioSupported() || st.job?.status === 'running') return false;
  const id = ++run;
  clearTimeout(retry);
  abort = new AbortController();
  const { signal } = abort;
  const info = rangeInfo(st.saved, reciter, s, from, to);
  const todo: string[] = [];
  for (let a = from; a <= to; a++) { const u = audioUrl(reciter, s, a); if (!st.saved[u]) todo.push(u); }
  set({ job: { reciter, s, from, to, ...info, status: 'running' } });
  keepAwake(true);
  try { navigator.storage?.persist?.()?.catch(() => undefined); } catch { /* ignore */ }

  let end = null as JobStatus | null;
  const stopWith = (x: JobStatus) => { end ??= x; abort?.abort(); };
  const mine = () => id === run && !end;
  try {
    const cache = await caches.open(AUDIO_CACHE);
    const worker = async () => {
      while (mine() && todo.length) {
        const url = todo.shift()!;
        for (let t = 1; mine(); t++) {
          try {
            const blob = await getFile(url, signal);
            if (!mine()) return;
            await cache.put(url, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } }));
            if (id !== run) { set({ saved: { ...st.saved, [url]: blob.size } }); writeIndex(); return; } // stopped while saving
            const j = st.job!;
            set({ saved: { ...st.saved, [url]: blob.size }, job: { ...j, done: j.done + 1, bytes: j.bytes + blob.size } });
            if (st.job!.done % 10 === 0) writeIndex();
            break;
          } catch (e) {
            if (!mine()) return;
            if (isQuota(e)) { stopWith('full'); return; }
            if (e instanceof Permanent) { stopWith('failed'); return; }
            if (t >= TRIES) { stopWith('waiting'); return; }
            await wait(800 * t);
          }
        }
      }
    };
    const all = Promise.all(Array.from({ length: PARALLEL }, worker));
    active = all.catch(() => undefined);
    await all;
  } catch (e) { end ??= isQuota(e) ? 'full' : 'failed'; }
  if (id !== run) return false; // cancelled: cancel() has already cleaned up
  writeIndex();
  keepAwake(false);
  if (!end) { set({ job: null }); return true; }
  set({ job: { ...st.job!, status: end } });
  if (end === 'waiting') retry = setTimeout(resume, 20_000);
  return false;
}

/** Continue a download that stopped because the internet did. */
export function resume() {
  const j = st.job;
  if (j && j.status !== 'running') download(j.reciter, j.s, j.from, j.to);
}

/** Stop. What is already saved stays saved. */
export function cancel() {
  run++;
  clearTimeout(retry);
  abort?.abort();
  set({ job: null });
  writeIndex();
  keepAwake(false);
}

export async function removeSurah(reciter: ReciterKey, s: number): Promise<void> {
  if (st.job && st.job.reciter === reciter && st.job.s === s) cancel();
  await active; // a file being written right now must not land after the delete
  const prefix = audioUrl(reciter, s, 1).slice(0, -'001.mp3'.length);
  const cache = await caches.open(AUDIO_CACHE);
  const urls = (await cache.keys()).map(r => r.url).filter(u => u.startsWith(prefix));
  await Promise.all(urls.map(u => cache.delete(u)));
  const saved = { ...st.saved };
  for (const u of Object.keys(saved)) if (u.startsWith(prefix)) { delete saved[u]; forget(u); }
  set({ saved });
  writeIndex();
}

if (typeof window !== 'undefined') {
  loadSaved();
  const again = () => { if (st.job?.status === 'waiting' && document.visibilityState === 'visible') resume(); };
  window.addEventListener('online', again);
  document.addEventListener('visibilitychange', () => {
    again();
    // the phone drops the screen lock when the app is hidden
    if (st.job?.status === 'running' && document.visibilityState === 'visible') keepAwake(true);
  });
}

// ---------- playing ----------
const blobs = new Map<string, string>(); // recent saved files, ready to play
function forget(url: string) {
  const b = blobs.get(url);
  if (b) { URL.revokeObjectURL(b); blobs.delete(url); }
}

/** What the player should play: the saved copy when there is one (ready at once, or after reading it), otherwise the online file. */
export function playable(url: string): string | Promise<string> {
  const ready = blobs.get(url);
  if (ready) { blobs.delete(url); blobs.set(url, ready); return ready; }
  if (!offlineAudioSupported() || (st.ready && !st.saved[url])) return url;
  return (async () => {
    try {
      const hit = await (await caches.open(AUDIO_CACHE)).match(url);
      if (!hit) return url;
      const blob = await hit.blob();
      const again = blobs.get(url);
      if (again) return again;
      const src = URL.createObjectURL(blob);
      blobs.set(url, src);
      while (blobs.size > 6) forget(blobs.keys().next().value!);
      return src;
    } catch { return url; }
  })();
}

/** A blink of silence. iPhone only allows sound that starts inside the tap itself, and reading a saved file takes a moment. */
let quiet = '';
export function silence(): string {
  if (quiet) return quiet;
  const n = 400, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer);
  const str = (o: number, t: string) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
  return (quiet = 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b)));
}
