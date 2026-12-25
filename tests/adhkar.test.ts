import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import raw from '../src/data/adhkar.json';
import { keepFavourites, section } from '../src/data/adhkar';
import { adhkarDone } from '../src/lib/stats';

const letters = (s: string) => s.replace(/\(\(|\)\)|\([^)]*مَ?رَّ?[^)]*\)/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/[^ء-غف-ي]/g, '').replace('صلياللهعليهوسلم', '');
const source: string[] = JSON.parse(fs.readFileSync(new URL('../scripts/src-azkar-osamayy.json', import.meta.url), 'utf8')).rows
  .filter((r: string[]) => r[0] === 'أذكار المساء').map((r: string[]) => letters(r[1]));
const evening = section('evening'), morning = section('morning');

describe('evening adhkar', () => {
  it('has no morning wording, no brackets and no morning-only dhikr', () => {
    for (const i of evening.items) {
      expect(i.text, i.id).not.toMatch(/\[|إذا أمسى قال|إذا أصبح/);
      expect(letters(i.text), i.id).not.toMatch(/^اصبح|هذااليوم|انياصبحت|مااصبح|بكاصبحناوبكامسينا/);
    }
    expect(evening.items.map(i => i.id)).not.toContain('evening-20');
    expect(evening.items.map(i => i.id)).not.toContain('evening-21');
    expect(evening.items.length).toBe(21);
  });
  it('the evening wording matches the source word for word', () => {
    for (const id of [3, 4, 6, 7, 15, 16]) {
      const text = letters(evening.items.find(i => i.id === `evening-${id}`)!.text);
      expect(source, `evening-${id}`).toContain(text);
    }
  });
  it('leaves the morning section as it was', () => {
    expect(morning.items.length).toBe(23);
    const src = (raw as any[]).find(s => s.key === 'morning').items;
    for (const i of morning.items) expect(i.text).toBe(src.find((r: any) => r.id === i.id).text);
  });
  it('keeps saved progress, the 10 or 100 card and favourites', () => {
    const old = Object.fromEntries((raw as any[]).find(s => s.key === 'evening').items.map((i: any) => [i.id, i.count]));
    expect(adhkarDone(old, evening.items)).toBe(evening.items.length);
    expect(evening.items.find(i => i.id === 'evening-18')!.options).toEqual([10, 100]);
    expect(keepFavourites(['evening-20', 'evening-3', 'morning-20'])).toEqual(['morning-20', 'evening-3']);
  });
});
