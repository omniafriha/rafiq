import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { AyahMatcher, letterNames, norm, sameWord } from '../src/lib/tasmee';

const pages: [number, number, string][][] = JSON.parse(fs.readFileSync('public/data/quran-pages.json', 'utf8'));
const text = new Map<string, string>();
pages.forEach(pg => pg.forEach(([s, a, t]) => text.set(`${s}:${a}`, t)));
const words = (s: number, a: number) => text.get(`${s}:${a}`)!.split(/\s+/);
const say = (m: AyahMatcher, spoken: string) => spoken.split(' ').forEach(t => m.feed(t));
const wrongWords = (m: AyahMatcher) => m.mistakes.map(x => [x.kind, norm(m.words[x.idx])]);

describe('tasmee: matching words', () => {
  it('reads the mushaf spelling the way it is spoken', () => {
    expect(sameWord('الكتاب', 'ٱلۡكِتَٰبُ')).toBe(true);
    expect(sameWord('الصلاة', 'ٱلصَّلَوٰةَ')).toBe(true);
    expect(sameWord('رزقناهم', 'رَزَقۡنَٰهُمۡ')).toBe(true);
    expect(sameWord('أولئك', 'أُوْلَـٰٓئِكَ')).toBe(true);
    expect(sameWord('يؤمنون', 'يُؤۡمِنُونَ')).toBe(true);
    expect(sameWord('الزكاة', 'ٱلصَّلَوٰةَ')).toBe(false);
    expect(sameWord('من', 'ما')).toBe(false);
  });
  it('knows the separate letters at the start of surahs', () => {
    expect(letterNames(words(2, 1)[0])).toEqual(['الف', 'لام', 'ميم']);
    expect(letterNames(words(2, 2)[0])).toBeNull();
  });
});

describe('tasmee: following an ayah', () => {
  it('a correct recitation reveals every word with no mistakes', () => {
    const m = new AyahMatcher(words(2, 2));
    say(m, 'ذلك الكتاب لا ريب فيه هدى للمتقين');
    expect(m.done).toBe(true);
    expect(m.mistakes).toEqual([]);
  });
  it('الٓمٓ is said as letter names', () => {
    const m = new AyahMatcher(words(2, 1));
    say(m, 'ألف لام ميم');
    expect(m.done).toBe(true);
    expect(m.mistakes).toEqual([]);
  });
  it('a replaced word is a mistake, with what she said', () => {
    const m = new AyahMatcher(words(2, 3));
    say(m, 'الذين يؤمنون بالغيب ويقيمون الزكاة ومما رزقناهم ينفقون');
    expect(m.done).toBe(true);
    expect(wrongWords(m)).toEqual([['bad', 'الصلوه']]);
    expect(m.mistakes[0].said).toBe('الزكاة');
  });
  it('a skipped word is a mistake', () => {
    const m = new AyahMatcher(words(2, 4));
    say(m, 'والذين يؤمنون بما أنزل إليك وما من قبلك وبالآخرة هم يوقنون');
    expect(wrongWords(m)).toEqual([['miss', 'انزل']]);
  });
  it('stopping before the last word closes the ayah after silence', () => {
    const m = new AyahMatcher(words(2, 5));
    say(m, 'أولئك على هدى من ربهم وأولئك هم');
    expect(m.done).toBe(false);
    expect(m.silence()).toBe(true);
    expect(wrongWords(m)).toEqual([['miss', 'المفلحون']]);
  });
  it('silence in the middle of the ayah does not end it', () => {
    const m = new AyahMatcher(words(2, 5));
    say(m, 'أولئك على هدى');
    expect(m.silence()).toBe(false);
    expect(m.done).toBe(false);
  });
  it('starting the next ayah closes the end of this one', () => {
    const w7 = words(2, 7), next = words(2, 8)[0];
    const m = new AyahMatcher(w7, next);
    say(m, w7.slice(0, -2).map(norm).join(' ') + ' ' + norm(next));
    expect(m.done).toBe(true);
    expect(m.mistakes.map(x => x.kind)).toEqual(['miss', 'miss']);
  });
  it('interim words only move forward on a sure match', () => {
    const m = new AyahMatcher(words(2, 2));
    expect(m.feed('ذلك', true)).toBe(true);
    expect(m.feed('كلام', true)).toBe(false);
    expect(m.w).toBe(1);
    expect(m.mistakes).toEqual([]);
  });
  it('"مش فاكرة" reveals the next word as help', () => {
    const m = new AyahMatcher(words(2, 6));
    say(m, 'إن الذين كفروا');
    m.help();
    say(m, 'عليهم أأنذرتهم أم لم تنذرهم لا يؤمنون');
    expect(m.done).toBe(true);
    expect(wrongWords(m)).toEqual([['help', 'سوا']]);
  });
  it('one stray extra word from the recognizer is forgiven', () => {
    const m = new AyahMatcher(words(2, 2));
    say(m, 'ذلك الكتاب يعني لا ريب فيه هدى للمتقين');
    expect(m.done).toBe(true);
    expect(m.mistakes).toEqual([]);
  });
});
