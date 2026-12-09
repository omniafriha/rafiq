import nawawi from './nawawi.json';
import { ADHKAR } from './adhkar';
import { SURAHS } from '../lib/quran';
import { DayKey, diffDays } from '../lib/date';

export const NAWAWI: { n: number; text: string }[] = nawawi;
export const NAWAWI_SOURCE = {
  book: 'الأربعون النووية',
  author: 'الإمام يحيى بن شرف النووي',
  data: 'النص من مشروع hadith-api المفتوح (fawazahmed0)، وتخريج كل حديث مكتوب في آخره كما في الكتاب.',
  link: 'https://github.com/fawazahmed0/hadith-api',
};

export type CardKind = 'hadith' | 'verse' | 'dhikr' | 'word';
export const KIND_LABEL: Record<CardKind, string> = { hadith: 'حديث', verse: 'آية وتفسيرها', dhikr: 'ذكر وفضله', word: 'معنى كلمة قرآنية' };

const DHIKR_WITH_VIRTUE = ADHKAR.filter(s => s.key !== 'evening').flatMap(s => s.items.filter(i => i.virtue).map(i => ({ i, s })));
const TOTAL_AYAT = 6236;

function verseByIndex(idx: number): [number, number] {
  let k = idx % TOTAL_AYAT;
  for (const s of SURAHS) { if (k < s.ayahs) return [s.n, k + 1]; k -= s.ayahs; }
  return [1, 1];
}

export interface CardRef { id: string; kind: CardKind; n?: number; s?: number; a?: number; dhikrId?: string }

/** The same card for everyone on a given day, rotating through the four kinds. */
export function cardFor(day: DayKey): CardRef {
  const n = diffDays('2026-01-01', day) + 10000;
  const kinds: CardKind[] = ['hadith', 'verse', 'dhikr', 'word'];
  const kind = kinds[n % 4];
  const round = Math.floor(n / 4);
  if (kind === 'hadith') { const h = NAWAWI[round % NAWAWI.length]; return { id: `hadith:${h.n}`, kind, n: h.n }; }
  if (kind === 'dhikr') { const d = DHIKR_WITH_VIRTUE[round % DHIKR_WITH_VIRTUE.length]; return { id: `dhikr:${d.i.id}`, kind, dhikrId: d.i.id }; }
  const [s, a] = verseByIndex(round * 611 + (kind === 'word' ? 37 : 0));
  return { id: `${kind}:${s}:${a}`, kind, s, a };
}

export function parseCard(id: string): CardRef {
  const [kind, x, y] = id.split(':');
  if (kind === 'hadith') return { id, kind, n: +x };
  if (kind === 'dhikr') return { id, kind, dhikrId: x };
  return { id, kind: kind as CardKind, s: +x, a: +y };
}

export function findDhikr(id: string) {
  for (const s of ADHKAR) { const i = s.items.find(x => x.id === id); if (i) return { i, s }; }
  return null;
}
