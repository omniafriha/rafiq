import { PRAYERS, PrayerKey } from './prayer';

export interface DaySnapshot {
  prayers: number;          // fard prayers logged (any colour)
  sunnah: number;           // prayers with sunnah/nawafil ticked
  pages: number;            // Quran pages actually read
  quranGoal: boolean;       // goal covered (reading or balance)
  adhkar: number;           // adhkar sections fully completed
  night: boolean;           // any night prayer
  hifz: boolean;            // memorized or revised today
  listened: boolean;        // listened to memorized part today
}

export function goodThings(s: DaySnapshot): string[] {
  const out: string[] = [];
  if (s.prayers) out.push(s.prayers === 5 ? 'صليتي الخمس صلوات' : `سجلتي ${s.prayers} من الصلوات`);
  if (s.sunnah) out.push(s.sunnah === 1 ? 'صليتي سنة صلاة واحدة' : `صليتي سنة ${s.sunnah} صلوات`);
  if (s.pages) out.push(s.pages === 1 ? 'قريتي صفحة قرآن' : `قريتي ${s.pages} صفحات قرآن`);
  else if (s.quranGoal) out.push('وردك متغطّي من رصيدك');
  if (s.adhkar) out.push(`خلصتي ${s.adhkar} من الأذكار`);
  if (s.hifz) out.push('اشتغلتي على الحفظ');
  if (s.listened) out.push('سمعتي اللي حفظتيه');
  if (s.night) out.push('قمتي الليل');
  return out;
}

/** Closing line for the nightly review. Always kind, never guilt. */
export function closingMessage(s: DaySnapshot): { title: string; body: string } {
  const n = goodThings(s).length;
  if (n >= 5) return { title: 'يوم جميل ما شاء الله ✨', body: 'ربنا يتقبل منك ويثبتك. نامي مرتاحة، وبكرة إن شاء الله يكون أحلى.' };
  if (n >= 2) return { title: 'الحمد لله على كل خطوة 🌙', body: 'اللي عملتيه النهارده محسوب ومش قليل. بكرة أكيد هيكون أحسن بإذن الله.' };
  if (n === 1) return { title: 'خطوة صغيرة بس ثابتة 🤍', body: 'القليل الدايم أحسن من الكتير اللي بيقف. بكرة فرصة جديدة، ابدئي بحاجة واحدة بس.' };
  return { title: 'بكرة صفحة جديدة 🌅', body: 'كل يوم فرصة نرجع فيها لربنا. اختاري حاجة واحدة صغيرة تبدئي بيها بكرة، وإن شاء الله هيكون أحسن.' };
}

export function countSunnah(rec: Partial<Record<PrayerKey, boolean>> | undefined): number {
  return rec ? PRAYERS.filter(p => rec[p]).length : 0;
}

/** True once the review time has passed today (both "HH:MM", Cairo clock). */
export function reviewDue(nowHHMM: string, reviewTime: string): boolean {
  return nowHHMM >= reviewTime;
}
