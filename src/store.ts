import { useSyncExternalStore } from 'react';
import { DayKey, dayKey } from './lib/date';
import { GoalChange, ReadingEntry } from './lib/reading';
import { PrayerKey, PrayerSettings } from './lib/prayer';

/*
 * Local-first storage. Everything lives on this phone (localStorage) until a Supabase account is connected.
 * The shapes match the tables in supabase/schema.sql so syncing later is a straight copy.
 */

export type ThemeKey = 'galaxy' | 'pink' | 'nature' | 'classic' | 'midnight' | 'sky';
export type Mode = 'auto' | 'light' | 'dark';
export type PrayerStatus = 'green' | 'orange' | 'red';
export type DashCard = 'prayer' | 'quran' | 'adhkar' | 'tracker' | 'night' | 'week' | 'learn';
export const DASH_CARDS: Record<DashCard, string> = {
  prayer: 'الصلاة القادمة', tracker: 'صلواتي النهارده', quran: 'وردي من القرآن', adhkar: 'الأذكار',
  night: 'قيام الليل', week: 'الأسبوع', learn: 'اتعلم كل يوم',
};

export interface NightRecord { tahajjud?: boolean; qiyam?: boolean; witr?: boolean; rakaat?: number; note?: string }
export interface Bookmark { page: number; ts: number }
export interface SavedVerse { s: number; a: number; page: number; note: string; ts: number }
export interface Reflection { id: string; text: string; s?: number; a?: number; ts: number }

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
  };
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
}

const KEY = 'rafiq.v1';

export function defaultState(today = dayKey()): State {
  return {
    version: 1,
    onboarded: false,
    startDate: today,
    settings: {
      theme: 'galaxy',
      mode: 'auto',
      goals: [{ from: '2000-01-01', goal: 1 }],
      carryForward: true,
      prayer: { lat: 30.0444, lng: 31.2357, city: 'القاهرة', method: 'Egyptian', asr: 'shafi', adjust: {} },
      hijriOffset: 0,
      dashboard: { order: ['prayer', 'tracker', 'quran', 'adhkar', 'night', 'week', 'learn'], hidden: [] },
      reminders: { morning: '11:00', evening: 'بعد المغرب', sleep: '23:00', beforePrayerMin: 10 },
      quranFont: 26,
    },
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
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    const d = defaultState();
    // merge so new settings added in later versions get defaults
    const merged = { ...d, ...s, settings: { ...d.settings, ...s.settings, dashboard: { ...d.settings.dashboard, ...(s.settings?.dashboard ?? {}) }, reminders: { ...d.settings.reminders, ...(s.settings?.reminders ?? {}) } } };
    for (const c of d.settings.dashboard.order) if (!merged.settings.dashboard.order.includes(c)) merged.settings.dashboard.order.push(c);
    return merged;
  } catch {
    return defaultState();
  }
}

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
    replaceState({ ...defaultState(), ...data });
    return true;
  } catch { return false; }
}
