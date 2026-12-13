import { useEffect, useRef } from 'react';
import { celebrate, Celebration } from './components/Celebrate';
import { useReading } from './hooks';
import { actions, useStore } from './store';
import { ADHKAR } from './data/adhkar';
import { adhkarDone } from './lib/stats';
import { PRAYERS } from './lib/prayer';

const MSG: Record<string, Celebration> = {
  wird: { emoji: '📖', title: 'وردك النهارده خلص!', body: 'ما شاء الله تبارك الله. ربنا يجعل القرآن ربيع قلبك ونور صدرك. كمّلي كده، إنتي قدها.' },
  morning: { emoji: '🌤️', title: 'خلصتي أذكار الصباح', body: 'بدأتي يومك بذكر ربنا. ربنا يحفظك ويبارك لك في يومك كله.' },
  evening: { emoji: '🌙', title: 'خلصتي أذكار المساء', body: 'في حفظ الله وأمانه الليلة دي. ربنا يطمّن قلبك.' },
  sleep: { emoji: '✨', title: 'خلصتي أذكار النوم', body: 'نامي مطمّنة ومرتاحة. تصبحي على خير وعلى طاعة.' },
  afterPrayer: { emoji: '🤍', title: 'خلصتي أذكار بعد الصلاة', body: 'ربنا يتقبل صلاتك وذكرك. استمري، كل خطوة بتفرق.' },
  prayers: { emoji: '🕌', title: 'سجلتي الخمس صلوات!', body: 'الحمد لله اللي وفقك. ربنا يتقبل منك ويثبتك على الصلاة دايمًا.' },
};

/** Watches today's progress and celebrates each finished thing once. Things already finished when the app opens are not celebrated again. */
export function useCelebrations() {
  const r = useReading();
  const today = r.today;
  const adhkar = useStore(s => s.adhkar[today]);
  const prayers = useStore(s => s.prayers[today]);
  const ready = useRef(false);

  useEffect(() => {
    const done: string[] = [];
    const t = r.todayInfo;
    if (t && t.coveredBy === 'reading' && t.actual >= t.goal) done.push('wird');
    for (const k of ['morning', 'evening', 'sleep', 'afterPrayer']) {
      const sec = ADHKAR.find(s => s.key === k);
      if (sec && adhkarDone(adhkar, sec.items) === sec.items.length) done.push(k);
    }
    if (prayers && PRAYERS.every(p => prayers[p])) done.push('prayers');
    let shown = false;
    for (const k of done) {
      if (actions.markCelebrated(today, k) && ready.current && !shown) { celebrate(MSG[k]); shown = true; }
    }
    ready.current = true;
  }, [r, adhkar, prayers, today]);
}
