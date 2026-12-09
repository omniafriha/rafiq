import { DayKey, addDays, diffDays, rangeKeys } from './date';

export interface ReadingEntry {
  id: string;
  date: DayKey;
  pages: number;       // actual pages read in this entry
  page?: number;       // mushaf page number, when read inside the app
  source: 'app' | 'manual';
  ts: number;
}

export interface GoalChange { from: DayKey; goal: number }

export interface DayReading {
  date: DayKey;
  goal: number;
  actual: number;          // pages actually read that day (never inflated)
  covered: boolean;        // daily goal met (by reading, or by balance if carry-forward is on)
  coveredBy: 'reading' | 'balance' | 'partial' | null;
  balanceAfter: number;    // optional extra-reading balance left at the end of the day
}

export function goalOn(changes: GoalChange[], day: DayKey, fallback = 1): number {
  let g = fallback;
  for (const c of [...changes].sort((a, b) => (a.from < b.from ? -1 : 1))) if (c.from <= day) g = c.goal;
  return g;
}

/**
 * Two separate measurements:
 *  A. actual pages read per day (what really happened)
 *  B. goals covered. With carry-forward on, extra pages become a balance that may cover later goals.
 *     With it off, every day needs its own reading.
 * The balance never turns into "pages read" on a later day.
 */
export function computeReading(entries: ReadingEntry[], goals: GoalChange[], carryForward: boolean, start: DayKey, today: DayKey): DayReading[] {
  const byDay = new Map<DayKey, number>();
  for (const e of entries) byDay.set(e.date, (byDay.get(e.date) ?? 0) + e.pages);
  const first = [...byDay.keys(), start].sort()[0];
  let bank = 0;
  const out: DayReading[] = [];
  for (const k of rangeKeys(first, today)) {
    const goal = goalOn(goals, k);
    const actual = byDay.get(k) ?? 0;
    let covered: boolean, coveredBy: DayReading['coveredBy'] = null;
    if (!carryForward) {
      covered = actual >= goal;
      coveredBy = covered ? 'reading' : actual > 0 ? 'partial' : null;
      bank = 0;
    } else {
      const available = bank + actual;
      if (actual >= goal) { covered = true; coveredBy = 'reading'; bank = available - goal; }
      else if (available >= goal) { covered = true; coveredBy = 'balance'; bank = available - goal; }
      else { covered = false; coveredBy = actual > 0 ? 'partial' : null; bank = available; }
    }
    // An unfinished "today" is not a broken goal yet.
    out.push({ date: k, goal, actual, covered, coveredBy, balanceAfter: bank });
  }
  return out;
}

/** Consecutive covered days ending today (or yesterday, if today isn't covered yet). */
export function currentStreak(days: DayReading[], today: DayKey, pick: (d: DayReading) => boolean = d => d.covered): number {
  const map = new Map(days.map(d => [d.date, d]));
  let k = today;
  if (!(map.get(k) && pick(map.get(k)!))) k = addDays(today, -1);
  let n = 0;
  while (map.get(k) && pick(map.get(k)!)) { n++; k = addDays(k, -1); }
  return n;
}

export function longestStreak(days: DayReading[], pick: (d: DayReading) => boolean = d => d.covered): number {
  let best = 0, cur = 0, prev: DayKey | null = null;
  for (const d of days) {
    if (pick(d) && (prev === null || diffDays(prev, d.date) === 1)) cur++;
    else if (pick(d)) cur = 1;
    else cur = 0;
    best = Math.max(best, cur); prev = d.date;
  }
  return best;
}

export function summarize(days: DayReading[], from: DayKey, to: DayKey) {
  const inRange = days.filter(d => d.date >= from && d.date <= to);
  const pages = inRange.reduce((s, d) => s + d.actual, 0);
  const readingDays = inRange.filter(d => d.actual > 0).length;
  const covered = inRange.filter(d => d.covered).length;
  const n = Math.max(1, diffDays(from, to) + 1);
  return { pages, readingDays, covered, totalDays: n, avg: pages / n };
}
