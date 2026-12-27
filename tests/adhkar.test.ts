import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import raw from '../src/data/adhkar.json';
import { keepFavourites, keepProgress, section } from '../src/data/adhkar';
import { adhkarDone } from '../src/lib/stats';

const letters = (s: string) => s.replace(/\(\(|\)\)|\([^)]*مَ?رَّ?[^)]*\)/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/[^ء-غف-ي]/g, '').replace('صلياللهعليهوسلم', '');
const source: string[] = JSON.parse(fs.readFileSync(new URL('../scripts/src-azkar-osamayy.json', import.meta.url), 'utf8')).rows
  .filter((r: string[]) => r[0] === 'أذكار المساء').map((r: string[]) => letters(r[1]));
const evening = section('evening'), morning = section('morning');

describe('morning and evening adhkar', () => {
  it('has no morning wording, no brackets and no morning-only dhikr', () => {
    for (const i of evening.items) {
      expect(i.text, i.id).not.toMatch(/\[|إذا أمسى قال|إذا أصبح/);
      expect(letters(i.text), i.id).not.toMatch(/^اصبح|هذااليوم|انياصبحت|مااصبح|بكاصبحناوبكامسينا/);
    }
    expect(evening.items.map(i => i.id)).not.toContain('evening-20');
    expect(evening.items.map(i => i.id)).not.toContain('evening-21');
    expect(evening.items.length).toBe(23);
  });
  it('the evening wording matches the source word for word', () => {
    for (const id of [3, 4, 6, 7, 15, 16]) {
      const text = letters(evening.items.find(i => i.id === `evening-${id}`)!.text);
      expect(source, `evening-${id}`).toContain(text);
    }
  });
  it('the morning section has the book text without the evening brackets', () => {
    expect(morning.items.map(i => i.id)).not.toContain('morning-23');
    expect(evening.items.map(i => i.id)).toContain('evening-23');
    expect(morning.items.length).toBe(24);
    const src = (raw as any[]).find(s => s.key === 'morning').items;
    let cut = 0;
    for (const i of morning.items.filter(i => !i.id.startsWith('morning-2-'))) {
      const book: string = src.find((r: any) => r.id === i.id).text;
      expect(i.text, i.id).not.toMatch(/\[|\]|إذا أمسى/);
      expect(book.startsWith(i.text), i.id).toBe(true);
      if (book !== i.text) { cut++; expect(book.slice(i.text.length).trim(), i.id).toMatch(/^\[\s*وإذا أمسى قال.*\]$/); }
    }
    expect(cut).toBe(6);
  });
  it('gives each of the three surahs its own page and counter, with the book text', () => {
    for (const s of [morning, evening]) {
      const book: string = (raw as any[]).find(r => r.key === s.key).items[1].text;
      const parts = s.items.slice(1, 4);
      expect(parts.map(i => i.id)).toEqual(['ikhlas', 'falaq', 'nas'].map(k => `${s.key}-2-${k}`));
      expect(parts.map(i => i.count)).toEqual([3, 3, 3]);
      expect(parts.map(i => i.ref)).toEqual(['سورة الإخلاص', 'سورة الفلق', 'سورة الناس']);
      const bare = (t: string) => t.slice(0, t.lastIndexOf('﴾') + 1);
      for (const i of parts) expect(i.text.slice(bare(i.text).length)).toBe(book.slice(bare(book).length));
      expect(parts.map(i => bare(i.text)).join('.  ')).toBe(bare(book));
    }
    const once = keepProgress({ d: { 'morning-2': 2 } });
    expect(once.d).toMatchObject({ 'morning-2-ikhlas': 2, 'morning-2-falaq': 2, 'morning-2-nas': 2 });
    once.d['morning-2-nas'] = 3;
    expect(keepProgress(once)).toEqual(once);
    expect(keepFavourites(['evening-2'])).toEqual(['evening-2-ikhlas', 'evening-2-falaq', 'evening-2-nas']);
  });
  it('keeps saved progress, the 10 or 100 card and favourites', () => {
    const old = Object.fromEntries((raw as any[]).find(s => s.key === 'evening').items.map((i: any) => [i.id, i.count]));
    expect(adhkarDone(keepProgress({ d: old }).d, evening.items)).toBe(evening.items.length);
    const oldMorning = Object.fromEntries((raw as any[]).find(s => s.key === 'morning').items.map((i: any) => [i.id, i.count]));
    expect(adhkarDone(keepProgress({ d: oldMorning }).d, morning.items)).toBe(morning.items.length);
    expect(keepFavourites(['morning-23'])).toEqual(['evening-23']);
    expect(evening.items.find(i => i.id === 'evening-18')!.options).toEqual([10, 100]);
    expect(keepFavourites(['evening-20', 'evening-3', 'morning-20'])).toEqual(['morning-20', 'evening-3']);
  });
});
