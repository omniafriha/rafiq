import { describe, expect, it } from 'vitest';
import { BAQARAH_QUARTERS, currentQuarter, memorized, planWeek, unitsOf, weekStart, ayatOf, audioUrl } from '../src/lib/hifz';
import { parseTajweed, plainText } from '../src/lib/tajweed';
import { closingMessage, goodThings, reviewDue } from '../src/lib/review';
import fs from 'node:fs';

describe('hifz', () => {
  it('splits Al-Baqarah into its 20 Madinah-mushaf quarters', () => {
    expect(BAQARAH_QUARTERS).toHaveLength(20);
    expect(BAQARAH_QUARTERS[0]).toMatchObject({ from: 1, to: 25, page: 2 });
    expect(BAQARAH_QUARTERS[1]).toMatchObject({ from: 26, to: 43, page: 5 });
    expect(BAQARAH_QUARTERS[19]).toMatchObject({ from: 283, to: 286, page: 49 });
    expect(ayatOf(BAQARAH_QUARTERS)).toHaveLength(286);
  });
  it('covers every ayah of every surah exactly once', () => {
    const meta = JSON.parse(fs.readFileSync('src/data/surahs.json', 'utf8'));
    for (const s of meta.surahs) expect(ayatOf(unitsOf(s.n))).toHaveLength(s.ayahs);
    expect(unitsOf(112)).toHaveLength(1);
  });
  it('weeks start on Saturday and the current unit is the first not memorized', () => {
    expect(weekStart('2026-12-13')).toBe('2026-12-12'); // Sunday -> Saturday
    expect(weekStart('2026-12-12')).toBe('2026-12-12');
    const h = { surah: 2, startDate: '2026-12-12', done: { '2:1': 1, '2:2': 1 } as Record<string, number> };
    expect(planWeek(h, '2026-12-19')).toBe(2);
    expect(currentQuarter(h)?.n).toBe(3);
    h.done['112:1'] = 1;
    expect(memorized(h).map(q => `${q.s}:${q.n}`)).toEqual(['2:1', '2:2', '112:1']);
  });
  it('builds EveryAyah urls', () => {
    expect(audioUrl('Alafasy_128kbps', 2, 7)).toBe('https://everyayah.com/data/Alafasy_128kbps/002007.mp3');
  });
});

describe('tajweed', () => {
  it('parses nested and plain marks and keeps the letters', () => {
    const src = 'ءَامَن[o[ُوٓ[s[اْ]] إِذَا';
    expect(plainText(src)).toBe('ءَامَنُوٓاْ إِذَا');
    expect(parseTajweed(src).map(s => s.r ?? '-')).toEqual(['-', 'o', 's', '-']);
  });
  it('every ayah of the bundled text parses with no stray brackets', () => {
    const d: string[][] = JSON.parse(fs.readFileSync('public/data/tajweed.json', 'utf8'));
    expect(d.flat()).toHaveLength(6236);
    for (const a of d.flat()) expect(plainText(a)).not.toMatch(/[[\]]/);
  });
});

describe('nightly review', () => {
  it('is kind whatever happened', () => {
    const none = { prayers: 0, sunnah: 0, pages: 0, quranGoal: false, adhkar: 0, night: false, hifz: false, listened: false };
    expect(goodThings(none)).toEqual([]);
    expect(closingMessage(none).body).toMatch(/بكرة/);
    expect(closingMessage({ ...none, prayers: 5, sunnah: 3, pages: 2, adhkar: 2, hifz: true }).title).toMatch(/ما شاء الله/);
    expect(reviewDue('21:59', '22:00')).toBe(false);
    expect(reviewDue('22:00', '22:00')).toBe(true);
  });
});
