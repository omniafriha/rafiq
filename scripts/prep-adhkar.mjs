// Builds adhkar data from Hisn al-Muslim (Sa'id ibn Wahf al-Qahtani) via rn0x/Adhkar-json,
// adding the hadith collection name + virtue from osamayy/azkar-db when the text matches.
import fs from 'node:fs';
const rn = JSON.parse(fs.readFileSync(new URL('./src-adhkar-rn0x.json', import.meta.url)));
const os = JSON.parse(fs.readFileSync(new URL('./src-azkar-osamayy.json', import.meta.url))).rows;
const norm = s => s.replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[^ء-ي]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const osIdx = os.filter(r => r[4]).map(r => ({ cat: r[0], k: norm(r[1].replace(/^.*?\(\(/s, '')), ref: r[4].trim().replace('أبن', 'ابن').replace('الكرسى','الكرسي'), virtue: (r[2] || '').trim() }));
const MATCH_CATS = { morning: ['أذكار الصباح'], evening: ['أذكار الصباح', 'أذكار المساء'], general: ['التسبيح، التحميد، التهليل، التكبير'], istighfar: ['الاستغفار و التوبة'] };
// Well-established references added by hand (Sahih al-Bukhari).
const MANUAL = { rain: 'البخاري', afterRain: 'البخاري ومسلم' };
function match(text, key) {
  const cats = MATCH_CATS[key]; if (!cats) return null;
  const k = norm(text).replace(/^(اعوذباللهمنالشيطانالرجيم|بسماللهالرحمنالرحيم)/, '');
  const p = k.slice(0, 24);
  return osIdx.find(o => cats.includes(o.cat) && o.k.replace(/^(اعوذباللهمنالشيطانالرجيم|بسماللهالرحمنالرحيم)/, '').startsWith(p)) || null;
}
const sections = [
  ['morning', 'أذكار الصباح', 'أذكار الصباح والمساء'],
  ['evening', 'أذكار المساء', 'أذكار الصباح والمساء'],
  ['afterPrayer', 'أذكار بعد الصلاة', 'الأذكار بعد السلام من الصلاة'],
  ['sleep', 'أذكار النوم', 'أذكار النوم'],
  ['waking', 'أذكار الاستيقاظ', 'أذكار الاستيقاظ من النوم'],
  ['general', 'تسبيح وتحميد وتهليل', 'فضل التسبيح و التحميد، و التهليل، و التكبير'],
  ['istighfar', 'الاستغفار والتوبة', 'الاستغفار و التوبة'],
  ['rain', 'عند نزول المطر', 'الدعاء إذا نزل المطر'],
  ['afterRain', 'بعد نزول المطر', 'الذكر بعد نزول المطر'],
  ['wind', 'عند هبوب الريح', 'دعاء الريح'],
  ['travel', 'دعاء السفر', 'دعاء السفر'],
];
const out = []; let matched = 0, total = 0;
for (const [key, title, cat] of sections) {
  const c = rn.find(x => x.category.trim() === cat);
  if (!c) throw new Error('missing ' + cat);
  const items = c.array.map(a => {
    const m = match(a.text, key) || (MANUAL[key] ? { ref: MANUAL[key] } : null); total++; if (m) matched++;
    return { id: `${key}-${a.id}`, text: a.text.trim(), count: a.count || 1, ref: m ? m.ref : null, virtue: m && m.virtue ? m.virtue : null };
  });
  out.push({ key, title, chapter: c.id, chapterTitle: c.category.trim(), items });
}
fs.writeFileSync(new URL('../src/data/adhkar.json', import.meta.url), JSON.stringify(out));
console.log('sections', out.length, 'items', total, 'with collection ref', matched);
for (const s of out) console.log(s.key, s.items.length, s.items.map(i => i.ref || '-').join(' | '));
