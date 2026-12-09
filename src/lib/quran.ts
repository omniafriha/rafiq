import meta from '../data/surahs.json';

export type Verse = [surah: number, ayah: number, text: string];
export interface SurahInfo { n: number; name: string; en: string; type: string; ayahs: number; page: number }

export const SURAHS: SurahInfo[] = meta.surahs as SurahInfo[];
export const JUZ_START: number[] = meta.juzStart; // index 0 = juz 1
export const TOTAL_PAGES = 604;

export const QURAN_SOURCE = {
  text: 'نص المصحف برواية حفص عن عاصم (الرسم العثماني) من مجمع الملك فهد لطباعة المصحف الشريف، عن طريق موسوعة القرآن الكريم QuranEnc.',
  link: 'https://quranenc.com',
  pages: 'تقسيم الصفحات حسب مصحف المدينة (604 صفحة).',
};

let cache: Verse[][] | null = null;
let loading: Promise<Verse[][]> | null = null;

export function loadQuran(): Promise<Verse[][]> {
  if (cache) return Promise.resolve(cache);
  if (!loading) {
    loading = fetch(new URL('data/quran-pages.json', document.baseURI).toString())
      .then(r => { if (!r.ok) throw new Error('quran load ' + r.status); return r.json(); })
      .then(d => (cache = d))
      .catch(e => { loading = null; throw e; });
  }
  return loading;
}

export function juzOfPage(page: number): number {
  let j = 1;
  for (let i = 0; i < JUZ_START.length; i++) if (JUZ_START[i] <= page) j = i + 1;
  return j;
}

export function surahsOnPage(verses: Verse[]): number[] {
  return [...new Set(verses.map(v => v[0]))];
}

export function surahOfPage(page: number): SurahInfo {
  let s = SURAHS[0];
  for (const x of SURAHS) if (x.page <= page) s = x;
  return s;
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function ayahNumber(n: number): string {
  // The KFGQPC font draws Arabic digits inside the ayah-end frame by itself.
  return String(n).replace(/\d/g, d => AR_DIGITS[+d]);
}
