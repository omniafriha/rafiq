import { useMemo } from 'react';
import { Icon } from './Icon';
import { useReading } from '../hooks';
import { useStore } from '../store';
import { arNum } from '../lib/date';
import { daysWord, HabitKey, habitDays, habits, habitsMessage } from '../lib/habits';
import { section } from '../data/adhkar';

const ICON: Record<HabitKey, { icon: string; c: string }> = {
  morning: { icon: 'sun', c: 'c4' },
  evening: { icon: 'moon', c: 'c2' },
  quran: { icon: 'book', c: 'c3' },
  prayer: { icon: 'mosque', c: 'c1' },
};

/**
 * «استمراريتي»: days in a row for the four daily basics, with a kind word.
 * `open` lets each tile take her to where she does it; `more` opens the full statistics.
 */
export function StreaksCard({ open, more }: { open?: (k: HabitKey) => void; more?: () => void }) {
  const r = useReading();
  const prayers = useStore(s => s.prayers);
  const adhkar = useStore(s => s.adhkar);
  const reading = useStore(s => s.reading);
  const hs = useMemo(() => {
    const d = habitDays({ prayers, adhkar, reading }, section('morning').items, section('evening').items);
    return habits(d, r.today);
  }, [prayers, adhkar, reading, r.today]);

  return (
    <section className="card streaks-card">
      <div className="card-h">
        <h2><span className="ic c6"><Icon name="flame" /></span>استمراريتي</h2>
        {more && <button className="chip" onClick={more}>كل التفاصيل</button>}
      </div>
      <p className="note motive" style={{ margin: '0 0 12px' }}><Icon name="sparkle" size={18} />{habitsMessage(hs, arNum)}</p>
      <div className="streaks">
        {hs.map(h => (
          <button key={h.key} className={'streak' + (h.today ? ' done' : '')} onClick={open ? () => open(h.key) : undefined} disabled={!open}>
            <span className="row" style={{ gap: 8 }}>
              <span className={'ic ' + ICON[h.key].c}><Icon name={ICON[h.key].icon} /></span>
              <b className="streak-label">{h.label}</b>
            </span>
            <span className="streak-num"><b>{arNum(h.streak)}</b> {daysWord(h.streak)} ورا بعض</span>
            <span className={'streak-today' + (h.today ? ' on' : '')}>{h.today ? 'النهارده ✓' : 'لسه النهارده'}</span>
            <span className="muted small">أطول مرة: {arNum(h.best)} {daysWord(h.best)}</span>
          </button>
        ))}
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>بيتحسب اليوم لو: الأذكار خلصت كلها، أو قريتي ولو صفحة، أو سجّلتي الخمس صلوات. اليوم مبيضيعش من السلسلة غير لما يعدّي من غير ما تعمليه.</p>
    </section>
  );
}
