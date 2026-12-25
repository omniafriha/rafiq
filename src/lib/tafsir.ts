// Scholarly tafsir sources. Text comes from the Quranic Universal Library (QUL) exports,
// packaged by spa5k/tafsir_api v1.2.3. Short tafsirs ship with the app (work offline);
// long ones are fetched on demand from jsDelivr and cached.

export type TafsirKey = 'muyassar' | 'mukhtasar' | 'saadi' | 'ibnkathir' | 'gharib';

export interface TafsirInfo {
  key: TafsirKey; title: string; book: string; author: string; slug: string; qul: number; local: boolean;
}

export const TAFSIRS: TafsirInfo[] = [
  { key: 'muyassar', title: 'الميسر', book: 'التفسير الميسر', author: 'نخبة من العلماء، مجمع الملك فهد لطباعة المصحف الشريف', slug: 'ar-tafsir-muyassar', qul: 38, local: true },
  { key: 'mukhtasar', title: 'المختصر', book: 'المختصر في تفسير القرآن الكريم', author: 'مركز تفسير للدراسات القرآنية', slug: 'ar-tafsir-al-mukhtasar', qul: 251, local: true },
  { key: 'saadi', title: 'السعدي', book: 'تيسير الكريم الرحمن في تفسير كلام المنان', author: 'عبد الرحمن بن ناصر السعدي', slug: 'ar-tafseer-al-saddi', qul: 24, local: false },
  { key: 'ibnkathir', title: 'ابن كثير', book: 'تفسير القرآن العظيم', author: 'الحافظ ابن كثير', slug: 'ar-tafsir-ibn-kathir', qul: 22, local: false },
];

export const GHARIB: TafsirInfo = { key: 'gharib', title: 'معاني الكلمات', book: 'الميسر في غريب القرآن الكريم', author: '', slug: 'al-muyassar-fi-al-gharib', qul: 519, local: true };

export const TAFSIR_NOTE = 'رقم المجلد والصفحة مش موجودين في النسخة الرقمية دي، فبنحط رابط المصدر بدلهم.';

export const qulLink = (t: TafsirInfo) => `https://qul.tarteel.ai/resources/tafsir/${t.qul}`;
export const quranComLink = (s: number, a: number) => `https://quran.com/ar/${s}:${a}/tafsirs`;

const CDN = 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1.2.3/tafsir';
const surahCache = new Map<string, Promise<{ intro: string; ayat: string[] }>>();

function localSurah(key: TafsirKey, s: number) {
  const id = key + ':' + s;
  if (!surahCache.has(id)) {
    const p = fetch(new URL(`data/tafsir/${key}/${s}.json`, document.baseURI).toString())
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
    p.catch(() => surahCache.delete(id));
    surahCache.set(id, p);
  }
  return surahCache.get(id)!;
}

export async function getTafsir(t: TafsirInfo, s: number, a: number): Promise<string> {
  if (t.local) return (await localSurah(t.key, s)).ayat[a - 1] ?? '';
  const r = await fetch(`${CDN}/${t.slug}/${s}/${a}.json`);
  if (!r.ok) throw new Error(String(r.status));
  return String((await r.json()).text ?? '');
}

export async function getSurahIntro(s: number): Promise<string> {
  return (await localSurah('muyassar', s)).intro;
}

/**
 * الشرح البسيط: a friend-like Egyptian Arabic reflection per ayah, written for the app on top of the scholarly tafsir.
 * It is not tafsir and says so on screen; `from` names the tafsirs each one relies on.
 * Files live in public/data/simple/{surah}.json (precached, so they work offline) and grow surah by surah.
 */
export interface SimpleExplain { title: string; meaning: string; life: string; step: string; from: TafsirKey[]; about?: string }
const SIMPLE_SURAHS = [2];
const simpleCache = new Map<number, Promise<{ ayat: Record<string, SimpleExplain> }>>();

export async function getSimple(s: number, a: number): Promise<SimpleExplain | null> {
  if (!SIMPLE_SURAHS.includes(s)) return null;
  if (!simpleCache.has(s)) {
    const p = fetch(new URL(`data/simple/${s}.json`, document.baseURI).toString())
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
    p.catch(() => simpleCache.delete(s));
    simpleCache.set(s, p);
  }
  return (await simpleCache.get(s)!).ayat[a] ?? null;
}

/** Gentle questions to help personal reflection. Written by the app, not tafsir. */
export const REFLECTION_PROMPTS = [
  'إيه الكلمة أو الجملة اللي وقفتي عندها في الآية دي؟',
  'الآية دي ممكن تغيّر إيه في يومك النهارده؟',
  'إيه النعمة اللي الآية فكرتك بيها؟',
  'لو هتختصري معنى الآية لنفسك في سطر، هتقولي إيه؟',
  'فيه دعاء حابة تدعيه بعد ما قريتي الآية دي؟',
];
