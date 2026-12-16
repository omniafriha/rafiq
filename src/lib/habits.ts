import { addDays, DayKey } from './date';
import { PRAYERS } from './prayer';
import { adhkarDone, streakOf } from './stats';
import type { State } from '../store';

/** The four daily basics she follows: morning adhkar, evening adhkar, the Quran wird and the five prayers. */
export type HabitKey = 'morning' | 'evening' | 'quran' | 'prayer';

export interface Habit {
  key: HabitKey;
  label: string;
  /** what counts as "done" for a day, shown under the number */
  rule: string;
  streak: number;   // days in a row, ending today (or yesterday if today isn't done yet)
  best: number;     // longest run ever
  today: boolean;   // done today
  days: number;     // all days it was done
}

export const HABIT_LABEL: Record<HabitKey, string> = {
  morning: 'أذكار الصباح',
  evening: 'أذكار المساء',
  quran: 'ورد القرآن',
  prayer: 'الصلوات الخمس',
};

const RULE: Record<HabitKey, string> = {
  morning: 'خلّصتي الأذكار كلها',
  evening: 'خلّصتي الأذكار كلها',
  quran: 'قريتي ولو صفحة',
  prayer: 'سجّلتي الخمس صلوات',
};

/** Longest run of consecutive days in a list of day keys. */
export function bestRun(days: DayKey[]): number {
  const sorted = [...new Set(days)].sort();
  let best = 0, cur = 0;
  let prev: DayKey | null = null;
  for (const k of sorted) {
    cur = prev !== null && addDays(prev, 1) === k ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = k;
  }
  return best;
}

type Items = { id: string; count: number }[];

/** Days each habit was done. */
export function habitDays(
  s: Pick<State, 'prayers' | 'adhkar' | 'reading'>,
  morning: Items,
  evening: Items,
): Record<HabitKey, DayKey[]> {
  const full = (items: Items) => Object.keys(s.adhkar).filter(k => items.length > 0 && adhkarDone(s.adhkar[k], items) === items.length);
  const read = new Map<DayKey, number>();
  for (const e of s.reading) read.set(e.date, (read.get(e.date) ?? 0) + e.pages);
  return {
    morning: full(morning),
    evening: full(evening),
    quran: [...read].filter(([, p]) => p > 0).map(([k]) => k),
    prayer: Object.keys(s.prayers).filter(k => PRAYERS.every(p => !!s.prayers[k]?.[p])),
  };
}

export function habits(days: Record<HabitKey, DayKey[]>, today: DayKey): Habit[] {
  return (Object.keys(HABIT_LABEL) as HabitKey[]).map(key => {
    const d = days[key];
    return {
      key, label: HABIT_LABEL[key], rule: RULE[key],
      streak: streakOf(d, today),
      best: bestRun(d),
      today: d.includes(today),
      days: new Set(d).size,
    };
  });
}

const MILESTONES = [3, 7, 14, 21, 30, 40, 60, 90, 100, 180, 365];

/** "٣ أيام" but "٢ يوم", "١١ يوم" (how it is said). */
export const daysWord = (n: number) => n >= 3 && n <= 10 ? 'أيام' : 'يوم';

/** One kind, encouraging line about the four basics. Never guilt. */
export function habitsMessage(hs: Habit[], arNum: (n: number) => string): string {
  const done = hs.filter(h => h.today);
  const left = hs.filter(h => !h.today);
  const atRisk = [...left].sort((a, b) => b.streak - a.streak)[0]; // longest run not done yet today
  const hit = hs.find(h => h.today && MILESTONES.includes(h.streak));
  if (hit) return `ما شاء الله! ${arNum(hit.streak)} ${daysWord(hit.streak)} ورا بعض في ${hit.label}. ربنا يثبّتك 🌟`;
  if (!left.length) return 'ما شاء الله! عملتي الأساسيات الأربعة النهارده. ربنا يتقبّل منك 🌟';
  if (!done.length && !hs.some(h => h.streak)) return 'كل رحلة بتبدأ بخطوة. ابدئي النهارده بحاجة واحدة، وهي هتجرّ اللي بعدها.';
  const names = left.map(h => h.label).join(' و');
  if (atRisk && atRisk.streak >= 2) return `${atRisk.label} ليها ${arNum(atRisk.streak)} ${daysWord(atRisk.streak)} ورا بعض. كمّليها النهارده عشان السلسلة متقطعش 💪`;
  return `${done.length ? `عملتي ${arNum(done.length)} من ٤ النهارده. ` : ''}فاضلك: ${names}. شوية بشوية 🤍`;
}
