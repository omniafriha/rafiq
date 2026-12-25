import { addDays, DayKey, diffDays, weekday } from './date';
import QUARTER_STARTS from '../data/quarters.json';
import meta from '../data/surahs.json';

/*
 * Memorization plan: a surah the user picks, split into rub' al-hizb units (one per week).
 * Quarter starts follow the Madinah mushaf (Hafs), from quran-meta's HizbQuarterList.
 * A surah with no quarter boundary inside it is one unit.
 */
export interface Quarter { n: number; s: number; from: number; to: number; page: number }

const SURAH_META = meta.surahs as { n: number; ayahs: number; page: number }[];
const STARTS = QUARTER_STARTS as [number, number, number][];

/** The memorization units of a surah (mushaf page of each unit's first ayah included). */
export function unitsOf(s: number): Quarter[] {
  const ayahs = SURAH_META[s - 1].ayahs;
  const cuts = [1, ...STARTS.filter(([x, a]) => x === s && a > 1).map(([, a]) => a)];
  // merge a very short opening piece (under 3 ayat) into the next one
  if (cuts.length > 1 && cuts[1] - cuts[0] < 3) cuts.splice(1, 1);
  return cuts.map((from, i) => {
    const to = (cuts[i + 1] ?? ayahs + 1) - 1;
    const q = STARTS.find(([x, a]) => x === s && a === from);
    return { n: i + 1, s, from, to, page: q ? q[2] : SURAH_META[s - 1].page };
  });
}

export const BAQARAH_QUARTERS: Quarter[] = unitsOf(2);

export interface HifzState { surah: number; startDate: DayKey; done: Record<string, number> }
export const unitKey = (q: Quarter) => `${q.s}:${q.n}`;

/** Saturday that starts the week holding this day (the app's week starts on Saturday). */
export function weekStart(k: DayKey): DayKey {
  return addDays(k, -((weekday(k) + 1) % 7));
}

/** Which plan week we are in (1-based), counted from the plan's first week. */
export function planWeek(h: HifzState, today: DayKey): number {
  return Math.floor(diffDays(weekStart(h.startDate), weekStart(today)) / 7) + 1;
}

/** The quarter to work on now: the first one not marked memorized. */
export function currentQuarter(h: HifzState, units = unitsOf(h.surah)): Quarter | null {
  return units.find(q => !h.done[unitKey(q)]) ?? null;
}

/** Every memorized unit, across all surahs the user has worked on, in mushaf order. */
export function memorized(h: HifzState): Quarter[] {
  const out: Quarter[] = [];
  const surahs = [...new Set(Object.keys(h.done).map(k => +k.split(':')[0]))].sort((a, b) => a - b);
  for (const s of surahs) out.push(...unitsOf(s).filter(q => h.done[unitKey(q)]));
  return out;
}

/** Ayah list [surah, ayah] for a set of quarters, in mushaf order. */
export function ayatOf(qs: Quarter[]): [number, number][] {
  const out: [number, number][] = [];
  for (const q of [...qs].sort((a, b) => a.s - b.s || a.n - b.n)) for (let a = q.from; a <= q.to; a++) out.push([q.s, a]);
  return out;
}

export const RECITERS = [
  { key: 'Alafasy_128kbps', name: 'مشاري راشد العفاسي' },
  { key: 'Husary_Muallim_128kbps', name: 'الحصري (المعلم، للحفظ)' },
  { key: 'Husary_128kbps', name: 'الحصري (مرتل)' },
  { key: 'Minshawy_Murattal_128kbps', name: 'المنشاوي (مرتل)' },
] as const;
export type ReciterKey = typeof RECITERS[number]['key'];

/** Per-ayah recitation files from EveryAyah.com (free, public). */
export function audioUrl(reciter: ReciterKey, s: number, a: number): string {
  const p = (n: number, w: number) => String(n).padStart(w, '0');
  return `https://everyayah.com/data/${reciter}/${p(s, 3)}${p(a, 3)}.mp3`;
}
export const AUDIO_SOURCE = 'التلاوات من موقع EveryAyah.com (ملفات لكل آية). بتشتغل بالنت، أو من غير نت لو حمّلتيها على الموبايل من صفحة الحفظ.';
