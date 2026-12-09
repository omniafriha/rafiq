import raw from './adhkar.json';

export interface Dhikr { id: string; text: string; count: number; ref: string | null; virtue: string | null }
export interface DhikrSection { key: string; title: string; chapter: number; chapterTitle: string; items: Dhikr[] }

export const ADHKAR: DhikrSection[] = raw as DhikrSection[];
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
