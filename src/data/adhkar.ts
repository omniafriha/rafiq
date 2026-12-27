import raw from './adhkar.json';

/** `count` is what makes the dhikr done. `options` lets the user pick a bigger number (e.g. 10 or 100); the smallest still counts as done. */
export interface Dhikr { id: string; text: string; count: number; ref: string | null; virtue: string | null; options?: number[] }
export interface DhikrSection { key: string; title: string; chapter: number; chapterTitle: string; items: Dhikr[] }

/** The same tahleel comes twice in the morning and evening (10 times, then 100 times). Show it once with a choice. */
function mergeTahleel(sections: DhikrSection[]): DhikrSection[] {
  return sections.map(s => {
    const a = s.items.find(i => i.id === s.key + '-18'), b = s.items.find(i => i.id === s.key + '-19');
    if (!a || !b || a.count !== 10 || b.count !== 100) return s;
    const merged: Dhikr = { ...a, options: [10, 100], virtue: a.virtue === b.virtue ? a.virtue : [a.virtue && `لو قلتيها ١٠ مرات: ${a.virtue}`, b.virtue && `لو قلتيها ١٠٠ مرة: ${b.virtue}`].filter(Boolean).join('\n') || null, ref: [a.ref, b.ref].filter(Boolean).join(' · ') || null };
    return { ...s, items: s.items.filter(i => i !== b).map(i => (i === a ? merged : i)) };
  });
}

/** Morning and evening: the long ones (100 times) go last, after the short ones. Same order otherwise. */
function longLast(sections: DhikrSection[]): DhikrSection[] {
  return sections.map(s => (s.key === 'morning' || s.key === 'evening')
    ? { ...s, items: [...s.items.filter(i => i.count < 100), ...s.items.filter(i => i.count >= 100)] }
    : s);
}

/**
 * Hisn al-Muslim has one chapter for morning and evening: it prints the morning wording and gives the evening one in brackets
 * ("وإذا أمسى قال…"). These are the same adhkar written out in full in their evening wording, so the evening section reads straight through.
 * The words follow those brackets and match the evening list in scripts/src-azkar-osamayy.json (tests/adhkar.test.ts checks every word).
 */
const EVENING_TEXT: Record<string, string> = {
  'evening-3': '((أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لاَ إِلَهَ إلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ)).',
  'evening-4': '((اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ)).',
  'evening-6': '((اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلاَئِكَتِكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلاَّ أَنْتَ وَحْدَكَ لاَ شَرِيكَ لَكَ، وَأَنَّ مُحَمَّداً عَبْدُكَ وَرَسُولُكَ)) (أربعَ مَرَّاتٍ).',
  'evening-7': '((اللَّهُمَّ مَا أَمْسَى بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لاَ شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ)).',
  'evening-15': '((أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ رَبِّ الْعَالَمِينَ، اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذِهِ اللَّيْلَةِ: فَتْحَهَا، وَنَصْرَهَا، وَنُورَهَا، وَبَرَكَتَهَا، وَهُدَاهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِيهَا وَشَرِّ مَا بَعْدَهَا)).',
  'evening-16': '((أَمْسَيْنَا عَلَى فِطْرَةِ الْإِسْلاَمِ، وَعَلَى كَلِمَةِ الْإِخْلاَصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صلى الله عليه وسلم، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ، حَنِيفاً مُسْلِماً وَمَا كَانَ مِنَ الْمُشرِكِينَ)).',
};
/** Abu Dawud 5073: said in the evening, it is the thanks of the night. */
const EVENING_VIRTUE: Record<string, string> = { 'evening-7': 'من قالها حين يمسي فقد أدى شكر ليلته.' };
/** Marked "إذا أصبح" (morning only) in the book, so they stay in the morning section only. */
export const MORNING_ONLY = ['evening-20', 'evening-21'];
/** Marked "إذا أمسى" (evening only) in the book, so it stays in the evening section only. */
export const EVENING_ONLY = ['morning-23'];
/** The book prints these three surahs as one dhikr (3 times). Each gets its own page and counter in the morning and evening. */
const SURAHS_TOGETHER = ['morning-2', 'evening-2'];
const SURAH_PARTS = [['ikhlas', 'سورة الإخلاص'], ['falaq', 'سورة الفلق'], ['nas', 'سورة الناس']];
const partIds = (id: string) => SURAH_PARTS.map(([k]) => `${id}-${k}`);

function splitSurahs(sections: DhikrSection[]): DhikrSection[] {
  return sections.map(s => ({
    ...s,
    items: s.items.flatMap(i => {
      if (!SURAHS_TOGETHER.includes(i.id)) return [i];
      const texts = i.text.match(/بسم الله الرحمن الرحيم ﴿[^﴾]*﴾/g) ?? [];
      const times = i.text.slice(i.text.lastIndexOf('﴾') + 1); // "(three times)."
      return partIds(i.id).map((id, n) => ({ ...i, id, text: texts[n] + times, ref: SURAH_PARTS[n][1] }));
    }),
  }));
}

/** Days saved before the split counted the three surahs together: give each surah that same count, so finished days stay finished. */
export function keepProgress(adhkar: Record<string, Record<string, number>>): Record<string, Record<string, number>> {
  return Object.fromEntries(Object.entries(adhkar).map(([day, rec]) => {
    const next = { ...rec };
    for (const id of SURAHS_TOGETHER) if (id in rec) for (const p of partIds(id)) next[p] ??= rec[id];
    return [day, next];
  }));
}

/** Other ids stay the same, so progress saved on the phone still counts. A favourite of a dhikr that left one section points to its copy in the other. */
export const keepFavourites = (favs: string[]): string[] =>
  [...new Set(favs.flatMap(id => (SURAHS_TOGETHER.includes(id) ? partIds(id) : MORNING_ONLY.includes(id) ? id.replace('evening', 'morning') : EVENING_ONLY.includes(id) ? id.replace('morning', 'evening') : id)))];

function eveningWording(sections: DhikrSection[]): DhikrSection[] {
  return sections.map(s => s.key !== 'evening' ? s : {
    ...s,
    items: s.items.filter(i => !MORNING_ONLY.includes(i.id))
      .map(i => ({ ...i, text: EVENING_TEXT[i.id] ?? i.text, virtue: EVENING_VIRTUE[i.id] ?? i.virtue })),
  });
}

/** The morning section keeps the book's text as it is, without the evening wording in brackets. */
function morningWording(sections: DhikrSection[]): DhikrSection[] {
  return sections.map(s => s.key !== 'morning' ? s : {
    ...s,
    items: s.items.filter(i => !EVENING_ONLY.includes(i.id))
      .map(i => ({ ...i, text: i.text.replace(/\s*\[\s*وإذا أمسى قال[^\]]*\]/g, '') })),
  });
}

export const ADHKAR: DhikrSection[] = longLast(splitSurahs(morningWording(eveningWording(mergeTahleel(raw as DhikrSection[])))));
export const section = (key: string) => ADHKAR.find(s => s.key === key)!;

export const ADHKAR_SOURCE = {
  book: 'حصن المسلم من أذكار الكتاب والسنة',
  author: 'سعيد بن علي بن وهف القحطاني',
  data: 'النصوص منقولة من نسخة رقمية مفتوحة المصدر لكتاب حصن المسلم (مشروع Adhkar-json على GitHub).',
  link: 'https://github.com/rn0x/Adhkar-json',
  grading: 'درجة كل حديث وتخريجه الكامل موجودين في حواشي كتاب حصن المسلم. لسه ما أضفناهمش هنا، فالخانة دي بتقول كده بوضوح بدل ما نخمّن.',
};

// The sections shown on the Adhkar tab, in order.
export const MAIN_SECTIONS = ['morning', 'evening', 'afterPrayer', 'sleep', 'waking', 'general', 'istighfar'];
export const SITUATION_SECTIONS = ['rain', 'afterRain', 'wind', 'travel'];
