/*
 * Tajweed colouring. Text: Tanzil Uthmani (tanzil.net) with tajweed rule marks by GlobalQuran,
 * in the "[code[letters]" / "[code:n[letters]" format (same as alquran.cloud's quran-tajweed edition).
 */
export type Seg = { t: string; r?: string };

export const RULES: Record<string, { name: string; cls: string }> = {
  m: { name: 'مد لازم ٦ حركات', cls: 'tj-m6' },
  o: { name: 'مد واجب ٤ أو ٥ حركات', cls: 'tj-m4' },
  p: { name: 'مد جائز ٢ أو ٤ أو ٦', cls: 'tj-m2x' },
  n: { name: 'مد طبيعي حركتين', cls: 'tj-m2' },
  g: { name: 'غنة', cls: 'tj-gh' },
  f: { name: 'إخفاء', cls: 'tj-ikh' },
  c: { name: 'إخفاء شفوي', cls: 'tj-ikh' },
  a: { name: 'إدغام بغنة', cls: 'tj-idg' },
  w: { name: 'إدغام شفوي', cls: 'tj-idg' },
  i: { name: 'إقلاب', cls: 'tj-iql' },
  q: { name: 'قلقلة', cls: 'tj-q' },
  u: { name: 'إدغام بغير غنة', cls: 'tj-sil' },
  d: { name: 'إدغام متجانسين', cls: 'tj-sil' },
  b: { name: 'إدغام متقاربين', cls: 'tj-sil' },
  h: { name: 'همزة وصل', cls: 'tj-sil' },
  l: { name: 'لام شمسية', cls: 'tj-sil' },
  s: { name: 'حرف لا يُنطق', cls: 'tj-sil' },
};

/** Legend rows, one per colour. */
export const LEGEND: { cls: string; name: string }[] = [
  { cls: 'tj-m6', name: 'مد لازم ٦ حركات' },
  { cls: 'tj-m4', name: 'مد واجب ٤-٥ حركات' },
  { cls: 'tj-m2x', name: 'مد جائز ٢-٤-٦' },
  { cls: 'tj-m2', name: 'مد طبيعي حركتين' },
  { cls: 'tj-gh', name: 'غنة' },
  { cls: 'tj-ikh', name: 'إخفاء' },
  { cls: 'tj-idg', name: 'إدغام بغنة' },
  { cls: 'tj-iql', name: 'إقلاب' },
  { cls: 'tj-q', name: 'قلقلة' },
  { cls: 'tj-sil', name: 'لا يُنطق أو إدغام بغير غنة' },
];

export function parseTajweed(src: string): Seg[] {
  // Marks can nest ("[o[ُوٓ[s[اْ]]"), so walk the string with a stack; the innermost rule colours the letters.
  const out: Seg[] = [];
  const stack: string[] = [];
  let buf = '';
  const flush = () => { if (buf) { const r = stack[stack.length - 1] || undefined; const last = out[out.length - 1]; if (last && last.r === r) last.t += buf; else out.push(r ? { t: buf, r } : { t: buf }); buf = ''; } };
  const open = /^\[([a-z])(?::\d+)?\[/;
  for (let i = 0; i < src.length;) {
    if (src[i] === '[') {
      const m = open.exec(src.slice(i, i + 12));
      if (m) { flush(); stack.push(m[1]); i += m[0].length; continue; }
      flush(); stack.push(''); i++; continue; // one malformed mark in the source (32:3) has no rule code
    }
    if (src[i] === ']' && stack.length) { flush(); stack.pop(); i++; continue; }
    buf += src[i++];
  }
  flush();
  return joinClusters(out);
}

const MARK = /^[\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/;
const CLUSTER_END = /[^\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\s][\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]*$/;

/** A piece that starts with a combining mark can't be shaped alone (browsers draw a dotted circle),
 *  so pull the letter it sits on into the same piece. */
function joinClusters(segs: Seg[]): Seg[] {
  for (let i = 1; i < segs.length; i++) {
    if (!MARK.test(segs[i].t)) continue;
    const m = CLUSTER_END.exec(segs[i - 1].t);
    if (!m) continue;
    segs[i - 1].t = segs[i - 1].t.slice(0, m.index);
    segs[i].t = m[0] + segs[i].t;
  }
  return segs.filter(s => s.t);
}

export function plainText(src: string): string {
  return parseTajweed(src).map(s => s.t).join('');
}

export const TAJWEED_SOURCE = 'النص الملوّن: مصحف تنزيل بالرسم العثماني (tanzil.net) مع علامات أحكام التجويد من GlobalQuran. الألوان للمساعدة في التلاوة ومش بديل عن التلقي من شيخ.';

let cache: string[][] | null = null;
let loading: Promise<string[][]> | null = null;
export function loadTajweed(): Promise<string[][]> {
  if (cache) return Promise.resolve(cache);
  if (!loading) {
    loading = fetch(new URL('data/tajweed.json', document.baseURI).toString())
      .then(r => { if (!r.ok) throw new Error('tajweed ' + r.status); return r.json(); })
      .then(d => (cache = d))
      .catch(e => { loading = null; throw e; });
  }
  return loading;
}
