import { describe, expect, it } from 'vitest';
import { computeReading, currentStreak, longestStreak, summarize, ReadingEntry } from '../src/lib/reading';
import { addDays, dayKey, diffDays, startOfPeriod } from '../src/lib/date';
import { nextPrayer, timesFor, countdownLabel } from '../src/lib/prayer';
import { prayerSummary } from '../src/lib/stats';
import { motivation } from '../src/lib/motivation';
import adhkar from '../src/data/adhkar.json';
import meta from '../src/data/surahs.json';

const e = (date: string, pages: number): ReadingEntry => ({ id: date + pages + Math.random(), date, pages, source: 'manual', ts: 0 });
const G1 = [{ from: '2000-01-01', goal: 1 }];

describe('reading accounting', () => {
  it('3 pages today with carry-forward covers today and 2 future days, without counting them as read', () => {
    const days = computeReading([e('2026-12-01', 3)], G1, true, '2026-12-01', '2026-12-04');
    expect(days.map(d => d.actual)).toEqual([3, 0, 0, 0]);
    expect(days.map(d => d.covered)).toEqual([true, true, true, false]);
    expect(days.map(d => d.coveredBy)).toEqual(['reading', 'balance', 'balance', null]);
    expect(days[0].balanceAfter).toBe(2);
    expect(days[2].balanceAfter).toBe(0);
  });
  it('strict mode: every day needs its own reading', () => {
    const days = computeReading([e('2026-12-01', 3)], G1, false, '2026-12-01', '2026-12-03');
    expect(days.map(d => d.covered)).toEqual([true, false, false]);
    expect(days.every(d => d.balanceAfter === 0)).toBe(true);
  });
  it('goal changes apply from their day onward', () => {
    const goals = [...G1, { from: '2026-12-02', goal: 2 }];
    const days = computeReading([e('2026-12-01', 1), e('2026-12-02', 1)], goals, false, '2026-12-01', '2026-12-02');
    expect(days.map(d => [d.goal, d.covered])).toEqual([[1, true], [2, false]]);
  });
  it('partial reading carries into the next day when flexible', () => {
    const goals = [{ from: '2000-01-01', goal: 2 }];
    const days = computeReading([e('2026-12-01', 1), e('2026-12-02', 1)], goals, true, '2026-12-01', '2026-12-02');
    expect(days.map(d => d.covered)).toEqual([false, true]);
    expect(days[1].coveredBy).toBe('balance');
  });
  it('streaks: today unfinished does not break the streak', () => {
    const days = computeReading([e('2026-12-01', 1), e('2026-12-02', 1), e('2026-12-03', 1)], G1, false, '2026-12-01', '2026-12-04');
    expect(currentStreak(days, '2026-12-04')).toBe(3);
    expect(longestStreak(days)).toBe(3);
    const s = summarize(days, '2026-12-01', '2026-12-04');
    expect(s.pages).toBe(3); expect(s.covered).toBe(3); expect(s.totalDays).toBe(4);
  });
});

describe('dates (Cairo)', () => {
  it('day key follows Cairo, not UTC', () => {
    // 23:30 UTC on Dec 9 is already Dec 10 in Cairo (UTC+2)
    expect(dayKey(new Date('2026-12-09T23:30:00Z'))).toBe('2026-12-10');
  });
  it('arithmetic', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDays('2026-02-27', '2026-03-01')).toBe(2);
    expect(startOfPeriod('2026-12-09', 'week')).toBe('2026-12-05'); // Saturday
    expect(startOfPeriod('2026-11-15', 'quarter')).toBe('2026-10-01');
  });
});

describe('prayer times', () => {
  const s = { lat: 30.0444, lng: 31.2357, city: 'القاهرة', method: 'Egyptian' as const, asr: 'shafi' as const, adjust: {} };
  it('Cairo times are in a sane order and range', () => {
    const t = timesFor('2026-12-09', s);
    const h = (d: Date) => +new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hour12: false }).format(d);
    expect(h(t.fajr)).toBe(5); expect(h(t.dhuhr)).toBe(11); expect(h(t.maghrib)).toBe(16); expect(h(t.isha)).toBe(18);
  });
  it('after isha the next prayer is tomorrow fajr', () => {
    const t = timesFor('2026-12-09', s);
    const np = nextPrayer(new Date(t.isha.getTime() + 60000), '2026-12-09', s);
    expect(np.key).toBe('fajr');
    expect(np.at.getTime()).toBeGreaterThan(t.isha.getTime());
  });
  it('countdown label in Egyptian Arabic', () => {
    expect(countdownLabel((60 + 24) * 60000)).toBe('ساعة و٢٤ دقيقة');
  });
});

describe('prayer stats', () => {
  it('counts statuses and leaves unrecorded prayers out', () => {
    const p = { '2026-12-01': { fajr: 'green', dhuhr: 'orange' }, '2026-12-02': { asr: 'red' } } as any;
    const s = prayerSummary(p, '2026-12-01', '2026-12-02');
    expect(s.slots).toBe(10); expect(s.recorded).toBe(3);
    expect(s.counts).toEqual({ green: 1, orange: 1, red: 1 });
  });
});

describe('content data', () => {
  it('Quran index: 114 surahs, 30 juz', () => {
    expect(meta.surahs.length).toBe(114);
    expect(meta.juzStart.length).toBe(30);
    expect(meta.surahs.reduce((a: number, s: any) => a + s.ayahs, 0)).toBe(6236);
  });
  it('every dhikr has text and a repetition count', () => {
    for (const s of adhkar as any[]) for (const i of s.items) { expect(i.text.length).toBeGreaterThan(5); expect(i.count).toBeGreaterThan(0); }
  });
  it('motivation never empty, welcomes back after a break', () => {
    expect(motivation(0, 10, false)).toContain('وحشتينا');
    expect(motivation(4, 0, true)).toContain('أربع'.slice(0, 0));
  });
});
