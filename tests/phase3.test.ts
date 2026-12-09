import { describe, expect, it } from 'vitest';
import { PROPHETS } from '../src/data/prophets';
import meta from '../src/data/surahs.json';
import { cardFor, parseCard, NAWAWI } from '../src/data/learning';
import { addDays } from '../src/lib/date';
import fs from 'node:fs';

describe('prophet stories', () => {
  it('every passage is a real verse range', () => {
    for (const p of PROPHETS) for (const ps of p.passages) {
      const s = meta.surahs[ps.s - 1];
      expect(ps.from).toBeGreaterThanOrEqual(1);
      expect(ps.to).toBeLessThanOrEqual(s.ayahs);
      expect(ps.from).toBeLessThanOrEqual(ps.to);
    }
  });
});

describe('daily learning', () => {
  it('rotates kinds, is stable per day, and round-trips ids', () => {
    const kinds = new Set<string>();
    for (let i = 0; i < 8; i++) { const c = cardFor(addDays('2026-12-09', i)); kinds.add(c.kind); expect(parseCard(c.id)).toEqual(c); }
    expect(kinds.size).toBe(4);
    expect(cardFor('2026-12-09')).toEqual(cardFor('2026-12-09'));
    expect(NAWAWI.length).toBe(42);
  });
});

describe('bundled tafsir', () => {
  it('has one entry per ayah for every surah', () => {
    for (const key of ['muyassar', 'mukhtasar', 'gharib']) for (const s of meta.surahs) {
      const d = JSON.parse(fs.readFileSync(`public/data/tafsir/${key}/${s.n}.json`, 'utf8'));
      expect(d.ayat.length).toBe(s.ayahs);
    }
  });
});
