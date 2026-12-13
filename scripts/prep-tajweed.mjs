// Packs the GlobalQuran tajweed-annotated Tanzil Uthmani text (npm @kmaslesa/tajweed, data.json) into
// public/data/tajweed.json as { s: [ayah strings...] } keyed by surah, after checking the ayah count.
import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync(new URL('./src-tajweed.json', import.meta.url)));
const meta = JSON.parse(fs.readFileSync(new URL('../src/data/surahs.json', import.meta.url)));
if (src.length !== 6236) throw new Error('expected 6236 ayat, got ' + src.length);
// This edition writes the small (dagger) alif after a letter as U+0672, which Quran fonts don't draw;
// Tanzil's Uthmani text, which it marks up, uses U+0670 there. Put U+0670 back so it renders.
for (let i = 0; i < src.length; i++) src[i] = src[i].replace(/\u0672/g, '\u0670');
const out = []; let k = 0;
for (const s of meta.surahs) { out.push(src.slice(k, k + s.ayahs)); k += s.ayahs; }
fs.writeFileSync(new URL('../public/data/tajweed.json', import.meta.url), JSON.stringify(out));
console.log('surahs', out.length, 'ayat', k);
