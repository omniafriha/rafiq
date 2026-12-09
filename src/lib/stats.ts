import { DayKey, Period, rangeKeys, startOfPeriod } from './date';
import { PRAYERS, PrayerKey } from './prayer';
import type { PrayerStatus, State } from '../store';

export interface PrayerSummary {
  slots: number;            // 5 x days in range
  recorded: number;
  counts: Record<PrayerStatus, number>;
  perPrayer: Record<PrayerKey, Record<PrayerStatus, number> & { recorded: number }>;
}

export function prayerSummary(prayers: State['prayers'], from: DayKey, to: DayKey): PrayerSummary {
  const counts = { green: 0, orange: 0, red: 0 };
  const perPrayer = Object.fromEntries(PRAYERS.map(p => [p, { green: 0, orange: 0, red: 0, recorded: 0 }])) as PrayerSummary['perPrayer'];
  const days = rangeKeys(from, to);
  let recorded = 0;
  for (const k of days) {
    const d = prayers[k]; if (!d) continue;
    for (const p of PRAYERS) {
      const st = d[p]; if (!st) continue;
      recorded++; counts[st]++; perPrayer[p][st]++; perPrayer[p].recorded++;
    }
  }
  return { slots: days.length * 5, recorded, counts, perPrayer };
}

export function periodRange(today: DayKey, period: Period): [DayKey, DayKey] {
  return [startOfPeriod(today, period), today];
}

/** Score for heatmap colouring: share of green among recorded prayers that day, plus how many were recorded. */
export function prayerDayTone(d: Partial<Record<PrayerKey, PrayerStatus>> | undefined): 'none' | 'green' | 'orange' | 'red' | 'mixed' {
  if (!d) return 'none';
  const v = Object.values(d);
  if (!v.length) return 'none';
  if (v.every(x => x === 'green')) return 'green';
  if (v.includes('red')) return 'red';
  if (v.includes('orange')) return 'orange';
  return 'mixed';
}

export function adhkarDone(rec: Record<string, number> | undefined, items: { id: string; count: number }[]): number {
  if (!rec) return 0;
  return items.filter(i => (rec[i.id] ?? 0) >= i.count).length;
}
