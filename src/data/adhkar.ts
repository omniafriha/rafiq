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

export const ADHKAR: DhikrSection[] = longLast(mergeTahleel(raw as DhikrSection[]));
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
