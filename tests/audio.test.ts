import { beforeEach, describe, expect, it, vi } from 'vitest';
import { audioUrl, ReciterKey } from '../src/lib/hifz';

const R: ReciterKey = 'Alafasy_128kbps';
const U = (s: number, a: number) => audioUrl(R, s, a);
let files: Map<string, Response>;
let putError: Error | null;
const mp3 = () => new Response(new Uint8Array(1000), { headers: { 'content-type': 'audio/mpeg' } });

async function load() {
  vi.resetModules();
  return import('../src/lib/audio');
}

beforeEach(() => {
  files = new Map();
  putError = null;
  vi.useRealTimers();
  const cache = {
    keys: async () => [...files.keys()].map(url => ({ url })),
    match: async (r: string | { url: string }) => files.get(typeof r === 'string' ? r : r.url)?.clone(),
    put: async (u: string, r: Response) => { if (putError) throw putError; files.set(u, r); },
    delete: async (u: string) => files.delete(u),
  };
  vi.stubGlobal('caches', { open: async () => cache });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
});

describe('offline recitation', () => {
  it('saves every ayah of a range and counts real sizes', async () => {
    const get = vi.fn(async () => mp3());
    vi.stubGlobal('fetch', get);
    const m = await load();
    expect(await m.download(R, 112, 1, 4)).toBe(true);
    expect([...files.keys()].sort()).toEqual([1, 2, 3, 4].map(a => U(112, a)));
    expect(m.rangeInfo(m.audioState().saved, R, 112, 1, 4)).toEqual({ total: 4, done: 4, bytes: 4000 });
    expect(m.audioState().job).toBeNull();
  });

  it('continues from where it stopped, without downloading again', async () => {
    const get = vi.fn(async (_: string) => mp3());
    vi.stubGlobal('fetch', get);
    const m = await load();
    await m.download(R, 2, 1, 3);
    await m.download(R, 2, 1, 5);
    expect(get.mock.calls.map(c => c[0])).toEqual([1, 2, 3, 4, 5].map(a => U(2, a)));
  });

  it('waits when the internet stops, keeps what it has, and can resume', async () => {
    vi.useFakeTimers();
    let online = true;
    vi.stubGlobal('fetch', async (u: string) => { if (!online || u === U(114, 6)) throw new TypeError('offline'); return mp3(); });
    const m = await load();
    const p = m.download(R, 114, 1, 6);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await p).toBe(false);
    expect(m.audioState().job).toMatchObject({ status: 'waiting', done: 5, total: 6 });
    vi.stubGlobal('fetch', async () => mp3());
    await vi.advanceTimersByTimeAsync(21000);
    expect(m.audioState().job).toBeNull();
    expect(files.size).toBe(6);
  });

  it('never saves a web page as recitation', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', async () => new Response('<html>'.repeat(300), { headers: { 'content-type': 'text/html' } }));
    const m = await load();
    const p = m.download(R, 112, 1, 1);
    await vi.advanceTimersByTimeAsync(5000);
    await p;
    expect(files.size).toBe(0);
    m.cancel();
  });

  it('says so when the phone is full', async () => {
    vi.stubGlobal('fetch', async () => mp3());
    putError = Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    const m = await load();
    expect(await m.download(R, 112, 1, 4)).toBe(false);
    expect(m.audioState().job?.status).toBe('full');
  });

  it('deletes one surah only', async () => {
    vi.stubGlobal('fetch', async () => mp3());
    const m = await load();
    await m.download(R, 112, 1, 4);
    await m.download(R, 113, 1, 5);
    await m.removeSurah(R, 112);
    expect([...files.keys()].every(u => u.includes('/113'))).toBe(true);
    expect(Object.keys(m.audioState().saved)).toHaveLength(5);
  });

  it('drops files the phone removed from the list', async () => {
    files.set(U(1, 1), mp3());
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ [U(1, 1)]: 1000, [U(1, 2)]: 1000 }), setItem: () => undefined });
    const m = await load();
    await m.loadSaved();
    expect(m.audioState().saved).toEqual({ [U(1, 1)]: 1000 });
  });

  it('estimates al-Baqarah near its real size', async () => {
    const m = await load();
    expect(m.letters('الٓمٓ')).toBe(3);
    expect(m.bytesPerLetter({}, R, () => 0)).toBeGreaterThan(4000);
    expect(m.bytesPerLetter({}, 'Husary_128kbps', () => 0)).toBeNull();
  });
});
