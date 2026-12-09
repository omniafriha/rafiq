// Packs per-surah tafsir files (spa5k/tafsir_api v1.2.3, exported from Quranic Universal Library)
// into public/data/tafsir/{key}/{surah}.json as { intro, ayat: string[] }.
import fs from 'node:fs';
const meta = JSON.parse(fs.readFileSync(new URL('../src/data/surahs.json', import.meta.url)));
const EDITIONS = { muyassar: 'ar-tafsir-muyassar', mukhtasar: 'ar-tafsir-al-mukhtasar', gharib: 'al-muyassar-fi-al-gharib' };
let issues = 0;
for (const [key, slug] of Object.entries(EDITIONS)) {
  const out = new URL(`../public/data/tafsir/${key}/`, import.meta.url);
  fs.mkdirSync(out, { recursive: true });
  for (const s of meta.surahs) {
    const rows = JSON.parse(fs.readFileSync(new URL(`./tafsir-src/${slug}/${s.n}.json`, import.meta.url)));
    const ayat = Array(s.ayahs).fill('');
    let intro = '';
    for (const r of rows) {
      let t = String(r.text ?? '').trim();
      const a = +r.ayah;
      if (a < 1 || a > s.ayahs) { issues++; continue; }
      // Some surah-start entries carry the surah introduction before an "[التفسير]" marker.
      const m = t.indexOf('[التفسير]');
      if (m >= 0) { intro = t.slice(0, m).trim(); t = t.slice(m + '[التفسير]'.length).trim(); }
      else if (a === 1 && t.startsWith('تسمية السورة')) { intro = t; t = ''; }
      ayat[a - 1] = ayat[a - 1] ? ayat[a - 1] + '\n\n' + t : t;
    }
    fs.writeFileSync(new URL(`${s.n}.json`, out), JSON.stringify({ intro, ayat }));
  }
  const empty = meta.surahs.reduce((n, s) => n + JSON.parse(fs.readFileSync(new URL(`${s.n}.json`, out))).ayat.filter(x => !x).length, 0);
  console.log(key, 'empty ayat:', empty);
}
console.log('out-of-range rows:', issues);
