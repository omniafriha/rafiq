// Builds page-indexed Quran data from the King Fahd Complex Uthmani Hafs text (via QuranEnc / quran-json@3.1.2)
// and Madani page boundaries from quran-meta (Hafs). Run: node scripts/prep-quran.mjs
import fs from 'node:fs';
import { findPage, findJuz } from 'quran-meta/hafs';
const src = JSON.parse(fs.readFileSync(new URL('./src-quran.json', import.meta.url)));
const pages = Array.from({ length: 604 }, () => []);
const surahs = [];
const juzStart = Array(31).fill(0);
let n = 0;
for (const s of src) {
  surahs.push({ n: s.id, name: s.name, en: s.transliteration, type: s.type, ayahs: s.total_verses, page: findPage(s.id, 1) });
  for (const v of s.verses) {
    const p = findPage(s.id, v.id); const j = findJuz(s.id, v.id);
    if (!juzStart[j]) juzStart[j] = p;
    pages[p - 1].push([s.id, v.id, v.text]); n++;
  }
}
if (n !== 6236) throw new Error('verse count ' + n);
if (pages.some(p => !p.length)) throw new Error('empty page');
fs.writeFileSync(new URL('../public/data/quran-pages.json', import.meta.url), JSON.stringify(pages));
fs.writeFileSync(new URL('../src/data/surahs.json', import.meta.url), JSON.stringify({ surahs, juzStart: juzStart.slice(1) }));
console.log('ok', n, 'p1', pages[0].length, 'p2', pages[1].map(x=>x[0]+':'+x[1]).join(','), 'p604', pages[603].map(x=>x[0]+':'+x[1]).join(','), 'juz', juzStart.slice(1).join(','));
