import { describe, expect, it } from 'vitest';
import { bestRun, habitDays, habits, habitsMessage } from '../src/lib/habits';
import { arNum } from '../src/lib/date';

const M = [{ id: 'm1', count: 1 }, { id: 'm2', count: 3 }];
const E = [{ id: 'e1', count: 1 }];
const all5 = { fajr: 'green', dhuhr: 'orange', asr: 'green', maghrib: 'red', isha: 'green' } as const;
const today = '2026-12-16';

describe('habits (استمراريتي)', () => {
  it('counts the longest run of days in a row', () => {
    expect(bestRun([])).toBe(0);
    expect(bestRun(['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06'])).toBe(3);
    expect(bestRun(['2026-12-31', '2027-01-01'])).toBe(2);
  });

  it('a day counts only when the habit is fully done', () => {
    const d = habitDays({
      adhkar: {
        '2026-12-15': { m1: 1, m2: 3, e1: 1 },
        '2026-12-16': { m1: 1, m2: 2 },          // morning not finished
      },
      prayers: {
        '2026-12-15': { ...all5 },
        '2026-12-16': { fajr: 'green' },          // only one prayer so far
      },
      reading: [
        { id: 'a', date: '2026-12-15', pages: 2, source: 'app', ts: 0 },
        { id: 'b', date: '2026-12-16', pages: 1, source: 'manual', ts: 0 },
      ],
    } as any, M, E);
    expect(d.morning).toEqual(['2026-12-15']);
    expect(d.evening).toEqual(['2026-12-15']);
    expect(d.quran.sort()).toEqual(['2026-12-15', '2026-12-16']);
    expect(d.prayer).toEqual(['2026-12-15']);
  });

  it('the streak stays alive until a whole day passes without it', () => {
    const hs = habits({
      morning: ['2026-12-14', '2026-12-15'],          // not yet today: still 2
      evening: ['2026-12-13'],                          // yesterday missed: 0
      quran: ['2026-12-14', '2026-12-15', '2026-12-16'],
      prayer: [],
    }, today);
    const by = Object.fromEntries(hs.map(h => [h.key, h]));
    expect(by.morning).toMatchObject({ streak: 2, today: false, best: 2 });
    expect(by.evening).toMatchObject({ streak: 0, best: 1 });
    expect(by.quran).toMatchObject({ streak: 3, today: true, best: 3 });
    expect(by.prayer).toMatchObject({ streak: 0, best: 0, days: 0 });
  });

  it('the message encourages and never blames', () => {
    const none = habits({ morning: [], evening: [], quran: [], prayer: [] }, today);
    expect(habitsMessage(none, arNum)).toContain('كل رحلة بتبدأ بخطوة');
    const allDone = habits({ morning: [today], evening: [today], quran: [today], prayer: [today] }, today);
    expect(habitsMessage(allDone, arNum)).toContain('الأساسيات الأربعة');
    const week = Array.from({ length: 7 }, (_, i) => `2026-12-${String(10 + i).padStart(2, '0')}`);
    const seven = habits({ morning: week, evening: [], quran: [], prayer: [] }, today);
    expect(habitsMessage(seven, arNum)).toContain('٧ أيام ورا بعض في أذكار الصباح');
    const keepGoing = habits({ morning: ['2026-12-14', '2026-12-15'], evening: [], quran: [], prayer: [] }, today);
    expect(habitsMessage(keepGoing, arNum)).toContain('متقطعش');
    // the streak at risk is named even when another one is longer and done today
    const mixed = habits({ morning: ['2026-12-13', '2026-12-14', '2026-12-15'], evening: [], quran: [], prayer: ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', today] }, today);
    expect(habitsMessage(mixed, arNum)).toContain('أذكار الصباح ليها ٣ أيام');
  });
});
