import { arNum } from './date';

export const MILESTONES = [
  { days: 1, title: 'أول يوم', note: 'البداية دايمًا أجمل خطوة.' },
  { days: 3, title: '3 أيام ورا بعض', note: 'الاستمرار بيتبني بالشكل ده.' },
  { days: 7, title: 'أسبوع كامل', note: 'ربنا يبارك لك في وقتك وعملك.' },
  { days: 14, title: 'أسبوعين', note: 'بقت عادة حلوة.' },
  { days: 30, title: 'شهر كامل', note: 'شهر من القرب. ما شاء الله.' },
  { days: 90, title: '3 شهور', note: 'ثبات جميل، ربنا يديمه.' },
  { days: 365, title: 'سنة كاملة', note: 'سنة كاملة من الاستمرار.' },
];

/**
 * Encouraging message based on the current streak and how long since the last reading.
 * Never shames, never measures acceptance. Every day is a new beginning.
 */
export function motivation(streak: number, daysSinceLast: number | null, coveredToday: boolean): string {
  if (daysSinceLast === null) return 'أهلًا بيكي في رفيق. نبدأ بصفحة واحدة النهارده؟';
  if (!coveredToday && daysSinceLast >= 4) return 'وحشتينا في رحلتك. مش لازم ترجعي بكل حاجة مرة واحدة. نبدأ بصفحة واحدة النهارده؟';
  if (streak >= 365) return 'سنة كاملة من الاستمرار. الحمد لله على التوفيق.';
  if (streak >= 30) return `${arNum(streak)} يوم من الاستمرار. ربنا يبارك لك في وقتك وعملك.`;
  if (streak >= 14) return `${arNum(streak)} يوم ورا بعض. خطوة صغيرة كل يوم وبتفرق.`;
  if (streak === 7) return 'أسبوع كامل من الاستمرار. ربنا يبارك لك في وقتك وعملك.';
  if (streak > 7) return `${arNum(streak)} أيام ورا بعض. كمّلي على مهلك.`;
  if (streak >= 4) return `${arNum(streak)} أيام جميلة! فاضل ${arNum(7 - streak)} ${7 - streak === 1 ? 'يوم' : 'أيام'} وتكمّلي أسبوع كامل. كمّلي.`;
  if (streak >= 1 && coveredToday) return 'خلّصتي ورد النهارده. الاستمرار أهم من الكمال.';
  if (streak >= 1) return 'ورد النهارده مستنيكي، ولو صفحة واحدة.';
  return 'كل يوم فرصة لبداية جديدة. صفحة واحدة تكفي النهارده.';
}

export function nextMilestone(streak: number) {
  return MILESTONES.find(m => m.days > streak) ?? null;
}
