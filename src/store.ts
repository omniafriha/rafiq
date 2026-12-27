import { useSyncExternalStore } from 'react';
import { DayKey, dayKey } from './lib/date';
import { GoalChange, ReadingEntry } from './lib/reading';
import { PrayerKey, PrayerSettings } from './lib/prayer';
import { HifzState, ReciterKey } from './lib/hifz';
import { keepFavourites, keepProgress } from './data/adhkar';

/*
 * Local-first storage. Everything lives on this phone (localStorage) until a Supabase account is connected.
 * The shapes match the tables in supabase/schema.sql so syncing later is a straight copy.
 */

export type ThemeKey = 'royal' | 'galaxy' | 'pink' | 'nature' | 'classic' | 'midnight' | 'sky';
export type Mode = 'auto' | 'light' | 'dark';
export type PrayerStatus = 'green' | 'orange' | 'red';
export type DashCard = 'streaks' | 'prayer' | 'quran' | 'hifz' | 'adhkar' | 'tracker' | 'night' | 'week' | 'learn';
export const DASH_CARDS: Record<DashCard, string> = {
  streaks: 'استمراريتي',
  prayer: 'الصلاة القادمة', tracker: 'صلواتي النهارده', quran: 'وردي من القرآن', hifz: 'جزء الحفظ', adhkar: 'الأذكار',
  night: 'قيام الليل', week: 'الأسبوع', learn: 'اتعلم كل يوم',
};

export interface NightRecord { tahajjud?: boolean; qiyam?: boolean; witr?: boolean; rakaat?: number; note?: string }
export interface Bookmark { page: number; ts: number }
export interface SavedVerse { s: number; a: number; page: number; note: string; ts: number }
export interface DayReview { best?: string; tomorrow?: string; hifz?: boolean; listened?: boolean; saved?: boolean; ts: number }
export interface Reflection { id: string; text: string; s?: number; a?: number; ts: number }

export interface Alarm { on: boolean; time: string }
export type PushKey = 'review' | 'kahf' | 'hifz' | 'morning' | 'evening' | 'sleep' | 'wird';
export interface PushItem { on: boolean; time: string; day?: number }
export type AlarmKey = 'wird' | 'morning' | 'evening' | 'mulk' | 'baqarah' | 'kahf';
export interface Khatma { pos: number; startedAt: DayKey; finished: { at: DayKey; from: number }[]; from: number }

export interface State {
  version: 1;
  onboarded: boolean;
  startDate: DayKey;
  settings: {
    theme: ThemeKey;
    mode: Mode;
    goals: GoalChange[];
    carryForward: boolean;
    prayer: PrayerSettings;
    hijriOffset: number;
    dashboard: { order: DashCard[]; hidden: DashCard[] };
    reminders: { morning: string; evening: string; sleep: string; beforePrayerMin: number };
    quranFont: number;
    reciter: ReciterKey;
    reviewTime: string;
    tajweed: boolean;
    alarms: Record<AlarmKey, Alarm>;
    push: { on: boolean; items: Record<PushKey, PushItem> };
    bells: Record<PrayerKey | 'sunrise', boolean>;
  };
  khatma: Khatma;
  reading: ReadingEntry[];
  lastPage: number;
  bookmarks: Bookmark[];
  saved: SavedVerse[];
  prayers: Record<DayKey, Partial<Record<PrayerKey, PrayerStatus>>>;
  adhkar: Record<DayKey, Record<string, number>>;
  favorites: string[];
  tasbeeh: { count: number; target: number; total: number };
  night: Record<DayKey, NightRecord>;
  reflections: Reflection[];
  learning: { done: Record<string, number>; saved: string[] };
  sunnah: Record<DayKey, Partial<Record<PrayerKey, boolean>>>;
  hifz: HifzState;
  reviews: Record<DayKey, DayReview>;
  celebrated: Record<DayKey, string[]>;
}

const KEY = 'rafiq.v1';

export function defaultState(today = dayKey()): State {
  return {
    version: 1,
    onboarded: false,
    startDate: today,
    settings: {
      theme: 'royal',
      mode: 'auto',
      goals: [{ from: '2000-01-01', goal: 1 }],
      carryForward: true,
      prayer: { lat: 30.0444, lng: 31.2357, city: 'القاهرة', method: 'Egyptian', asr: 'shafi', adjust: {} },
      hijriOffset: 0,
      dashboard: { order: ['streaks', 'prayer', 'tracker', 'quran', 'hifz', 'adhkar', 'night', 'week', 'learn'], hidden: [] },
      reminders: { morning: '11:00', evening: 'بعد المغرب', sleep: '23:00', beforePrayerMin: 10 },
      quranFont: 26,
      reciter: 'Alafasy_128kbps',
      reviewTime: '22:00',
      tajweed: true,
      alarms: {
        wird: { on: false, time: '20:00' },
        morning: { on: false, time: '07:00' },
        evening: { on: false, time: '17:30' },
        mulk: { on: false, time: '21:00' },
        baqarah: { on: false, time: '20:30' },
        kahf: { on: false, time: '10:00' },
      },
      push: { on: false, items: {
        review: { on: true, time: '22:00' },
        kahf: { on: true, time: '10:00', day: 5 },
        hifz: { on: true, time: '20:00', day: 3 },
        morning: { on: false, time: '07:00' },
        evening: { on: false, time: '17:00' },
        sleep: { on: false, time: '23:00' },
        wird: { on: false, time: '20:00' },
      } },
      bells: { fajr: true, sunrise: false, dhuhr: true, asr: true, maghrib: true, isha: true },
    },
    khatma: { pos: 1, from: 1, startedAt: today, finished: [] },
    reading: [],
    lastPage: 1,
    bookmarks: [],
    saved: [],
    prayers: {},
    adhkar: {},
    favorites: [],
    tasbeeh: { count: 0, target: 33, total: 0 },
    night: {},
    reflections: [],
    learning: { done: {}, saved: [] },
    sunnah: {},
    hifz: { surah: 2, startDate: today, done: {} },
    reviews: {},
    celebrated: {},
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    const d = defaultState();
    // merge so new settings added in later versions get defaults
    const merged = { ...d, ...s, settings: { ...d.settings, ...s.settings, dashboard: { ...d.settings.dashboard, ...(s.settings?.dashboard ?? {}) }, reminders: { ...d.settings.reminders, ...(s.settings?.reminders ?? {}) }, alarms: { ...d.settings.alarms, ...(s.settings?.alarms ?? {}) }, bells: { ...d.settings.bells, ...(s.settings?.bells ?? {}) }, push: { ...d.settings.push, ...(s.settings?.push ?? {}), items: { ...d.settings.push.items, ...(s.settings?.push?.items ?? {}) } } } };
    // Older saves had no khatma: start it where the reader stopped.
    if (!s.khatma) merged.khatma = { ...d.khatma, pos: s.lastPage ?? 1, from: s.lastPage ?? 1 };
    merged.favorites = keepFavourites(merged.favorites);
    merged.adhkar = keepProgress(merged.adhkar);
    const order = merged.settings.dashboard.order;
    d.settings.dashboard.order.forEach((c, i) => { if (!order.includes(c)) order.splice(Math.min(i, order.length), 0, c); });
    return merged;
  } catch {
    return defaultState();
  }
}

/** True when this browser really keeps what we save (false in private mode or blocked storage). */
export const storageOK: boolean = (() => {
  try {
    const k = 'rafiq.test';
    localStorage.setItem(k, '1');
    const ok = localStorage.getItem(k) === '1';
    localStorage.removeItem(k);
    return ok;
  } catch { return false; }
})();

/** Browsers inside other apps (Facebook, Instagram, WhatsApp, TikTok, Android WebView) often wipe saved data when closed. */
export const inAppBrowser: boolean = typeof navigator !== 'undefined' &&
  /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Snapchat|TikTok|musical_ly|Line\/|; wv\)/i.test(navigator.userAgent);

let state: State = typeof localStorage !== 'undefined' ? load() : defaultState();
const listeners = new Set<() => void>();

export function getState() { return state; }

export function setState(fn: (s: State) => State) {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  listeners.forEach(l => l());
}

export function replaceState(s: State) { setState(() => s); }

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => sel(state));
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

// ---------- actions ----------
export const actions = {
  setPrayer(day: DayKey, p: PrayerKey, st: PrayerStatus | null) {
    setState(s => {
      const d = { ...(s.prayers[day] ?? {}) };
      if (st) d[p] = st; else delete d[p];
      return { ...s, prayers: { ...s.prayers, [day]: d } };
    });
  },
  readPage(page: number, day = dayKey()) {
    setState(s => ({ ...s, lastPage: page, reading: [...s.reading, { id: uid(), date: day, pages: 1, page, source: 'app', ts: Date.now() }] }));
  },
  unreadPage(page: number, day = dayKey()) {
    setState(s => {
      const idx = [...s.reading].reverse().findIndex(e => e.date === day && e.page === page && e.source === 'app');
      if (idx < 0) return s;
      const real = s.reading.length - 1 - idx;
      return { ...s, reading: s.reading.filter((_, i) => i !== real) };
    });
  },
  addManual(pages: number, day = dayKey()) {
    if (pages <= 0) return;
    setState(s => ({ ...s, reading: [...s.reading, { id: uid(), date: day, pages, source: 'manual', ts: Date.now() }] }));
  },
  removeEntry(id: string) {
    setState(s => ({ ...s, reading: s.reading.filter(e => e.id !== id) }));
  },
  setGoal(goal: number, day = dayKey()) {
    setState(s => ({ ...s, settings: { ...s.settings, goals: [...s.settings.goals.filter(g => g.from !== day), { from: day, goal }] } }));
  },
  setLastPage(page: number) { setState(s => ({ ...s, lastPage: page })); },
  toggleBookmark(page: number) {
    setState(s => ({ ...s, bookmarks: s.bookmarks.some(b => b.page === page) ? s.bookmarks.filter(b => b.page !== page) : [...s.bookmarks, { page, ts: Date.now() }] }));
  },
  saveVerse(v: Omit<SavedVerse, 'ts'>) {
    setState(s => ({ ...s, saved: [...s.saved.filter(x => !(x.s === v.s && x.a === v.a)), { ...v, ts: Date.now() }] }));
  },
  unsaveVerse(sur: number, a: number) {
    setState(s => ({ ...s, saved: s.saved.filter(x => !(x.s === sur && x.a === a)) }));
  },
  dhikr(itemId: string, delta: number, max: number, day = dayKey()) {
    setState(s => {
      const d = { ...(s.adhkar[day] ?? {}) };
      d[itemId] = Math.max(0, Math.min(max, (d[itemId] ?? 0) + delta));
      return { ...s, adhkar: { ...s.adhkar, [day]: d } };
    });
  },
  setDhikr(itemId: string, value: number, day = dayKey()) {
    setState(s => ({ ...s, adhkar: { ...s.adhkar, [day]: { ...(s.adhkar[day] ?? {}), [itemId]: value } } }));
  },
  toggleFav(id: string) {
    setState(s => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter(f => f !== id) : [...s.favorites, id] }));
  },
  tasbeeh(op: 'inc' | 'reset' | { target: number }) {
    setState(s => {
      const t = s.tasbeeh;
      if (op === 'inc') return { ...s, tasbeeh: { ...t, count: t.count + 1, total: t.total + 1 } };
      if (op === 'reset') return { ...s, tasbeeh: { ...t, count: 0 } };
      return { ...s, tasbeeh: { ...t, target: op.target, count: 0 } };
    });
  },
  setNight(day: DayKey, patch: Partial<NightRecord>) {
    setState(s => ({ ...s, night: { ...s.night, [day]: { ...(s.night[day] ?? {}), ...patch } } }));
  },
  addReflection(text: string, s_?: number, a?: number) {
    if (!text.trim()) return;
    setState(s => ({ ...s, reflections: [{ id: uid(), text: text.trim(), s: s_, a, ts: Date.now() }, ...s.reflections] }));
  },
  removeReflection(id: string) { setState(s => ({ ...s, reflections: s.reflections.filter(r => r.id !== id) })); },
  learned(cardId: string) { setState(s => ({ ...s, learning: { ...s.learning, done: { ...s.learning.done, [cardId]: s.learning.done[cardId] ?? Date.now() } } })); },
  toggleCard(cardId: string) {
    setState(s => ({ ...s, learning: { ...s.learning, saved: s.learning.saved.includes(cardId) ? s.learning.saved.filter(x => x !== cardId) : [...s.learning.saved, cardId] } }));
  },
  setSunnah(day: DayKey, p: PrayerKey, v: boolean | null) {
    setState(s => {
      const d = { ...(s.sunnah[day] ?? {}) };
      if (v === null) delete d[p]; else d[p] = v;
      return { ...s, sunnah: { ...s.sunnah, [day]: d } };
    });
  },
  hifzDone(key: string, done: boolean) {
    setState(s => {
      const d = { ...s.hifz.done };
      if (done) d[key] = d[key] ?? Date.now(); else delete d[key];
      return { ...s, hifz: { ...s.hifz, done: d } };
    });
  },
  hifzStart(day: DayKey) { setState(s => ({ ...s, hifz: { ...s.hifz, startDate: day } })); },
  hifzSurah(surah: number, day: DayKey) { setState(s => ({ ...s, hifz: { ...s.hifz, surah, startDate: day } })); },
  saveReview(day: DayKey, patch: Partial<DayReview>) {
    setState(s => ({ ...s, reviews: { ...s.reviews, [day]: { ...(s.reviews[day] ?? {}), ...patch, ts: Date.now() } } }));
  },
  /** Returns true the first time this key is seen today, so each celebration shows once a day. */
  markCelebrated(day: DayKey, key: string): boolean {
    if (state.celebrated[day]?.includes(key)) return false;
    setState(s => ({ ...s, celebrated: { [day]: [...(s.celebrated[day] ?? []), key] } }));
    return true;
  },
  /** Finish the current wird: log its pages that weren't logged today, and move the khatma on. */
  finishWird(from: number, to: number, day = dayKey()): 'next' | 'khatma' {
    let res: 'next' | 'khatma' = 'next';
    setState(s => {
      const logged = new Set(s.reading.filter(e => e.date === day && e.source === 'app').map(e => e.page));
      const add: ReadingEntry[] = [];
      for (let p = from; p <= to; p++) if (!logged.has(p)) add.push({ id: uid(), date: day, pages: 1, page: p, source: 'app', ts: Date.now() });
      let k = s.khatma;
      if (to >= 604) {
        res = 'khatma';
        k = { pos: 1, from: 1, startedAt: day, finished: [...k.finished, { at: day, from: k.from }] };
      } else k = { ...k, pos: to + 1 };
      return { ...s, reading: [...s.reading, ...add], khatma: k, lastPage: k.pos };
    });
    return res;
  },
  setKhatmaPos(page: number) { setState(s => ({ ...s, khatma: { ...s.khatma, pos: page }, lastPage: page })); },
  newKhatma(page: number, day = dayKey()) { setState(s => ({ ...s, khatma: { ...s.khatma, pos: page, from: page, startedAt: day }, lastPage: page })); },
  setPushOn(on: boolean) {
    setState(s => ({ ...s, settings: { ...s.settings, push: { ...s.settings.push, on } } }));
  },
  setPushItem(k: PushKey, patch: Partial<PushItem>) {
    setState(s => ({ ...s, settings: { ...s.settings, push: { ...s.settings.push, items: { ...s.settings.push.items, [k]: { ...s.settings.push.items[k], ...patch } } } } }));
  },
  setAlarm(k: AlarmKey, patch: Partial<Alarm>) {
    setState(s => ({ ...s, settings: { ...s.settings, alarms: { ...s.settings.alarms, [k]: { ...s.settings.alarms[k], ...patch } } } }));
  },
  settings(patch: Partial<State['settings']>) {
    setState(s => ({ ...s, settings: { ...s.settings, ...patch } }));
  },
};

export function exportJSON(): string {
  return JSON.stringify({ app: 'rafiq', exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export function importJSON(text: string): boolean {
  try {
    const parsed = JSON.parse(text);
    const data = parsed?.data ?? parsed;
    if (data?.version !== 1) return false;
    const next = { ...defaultState(), ...data };
    replaceState({ ...next, favorites: keepFavourites(next.favorites), adhkar: keepProgress(next.adhkar) });
    return true;
  } catch { return false; }
}
