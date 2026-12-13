import { useState } from 'react';
import { Icon } from '../components/Icon';
import { PrayerTracker } from '../components/ui';
import { useReading, toast } from '../hooks';
import { actions, useStore } from '../store';
import { arNum, DayKey, gregorianLabel } from '../lib/date';
import { ADHKAR } from '../data/adhkar';
import { adhkarDone } from '../lib/stats';
import { closingMessage, countSunnah, DaySnapshot, goodThings } from '../lib/review';
import { currentQuarter } from '../lib/hifz';

export function Review({ day, onClose, openHifz }: { day: DayKey; onClose: () => void; openHifz: () => void }) {
  const r = useReading();
  const prayers = useStore(s => s.prayers[day]);
  const sunnah = useStore(s => s.sunnah[day]);
  const adhkar = useStore(s => s.adhkar[day]);
  const night = useStore(s => s.night[day]) ?? {};
  const rev = useStore(s => s.reviews[day]);
  const hifz = useStore(s => s.hifz);
  const [best, setBest] = useState(rev?.best ?? '');
  const [tomorrow, setTomorrow] = useState(rev?.tomorrow ?? '');
  const [done, setDone] = useState(false);
  const info = r.days.find(d => d.date === day);
  const sections = ['morning', 'evening', 'afterPrayer', 'sleep'].map(k => ADHKAR.find(s => s.key === k)!);
  const cur = currentQuarter(hifz);

  const snap: DaySnapshot = {
    prayers: prayers ? Object.keys(prayers).length : 0,
    sunnah: countSunnah(sunnah),
    pages: info?.actual ?? 0,
    quranGoal: !!info?.covered,
    adhkar: sections.filter(s => adhkarDone(adhkar, s.items) === s.items.length).length,
    night: !!(night.qiyam || night.tahajjud || night.witr),
    hifz: !!rev?.hifz,
    listened: !!rev?.listened,
  };

  if (done) {
    const m = closingMessage(snap);
    const good = goodThings(snap);
    return (
      <div className="stack center" style={{ gap: 14, padding: '8px 0' }}>
        <div className="glow-moon" aria-hidden="true">🌙</div>
        <h2 style={{ fontSize: 24 }}>{m.title}</h2>
        {good.length > 0 && (
          <ul className="goodlist">{good.map(g => <li key={g}><Icon name="check" size={16} />{g.replace(/\d+/g, d => arNum(+d))}</li>)}</ul>
        )}
        <p style={{ fontSize: 17 }}>{m.body}</p>
        {tomorrow.trim() && <p className="note">نيتك لبكرة: {tomorrow.trim()}</p>}
        <button className="btn primary block" onClick={onClose}>تصبحي على خير</button>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <p className="muted small">{gregorianLabel(day)}. املي اللي عملتيه، ومن غير أي ضغط.</p>

      <section className="rv">
        <h3><span className="ic c1"><Icon name="check" /></span>الصلوات والسنن</h3>
        <PrayerTracker day={day} />
      </section>

      <section className="rv">
        <h3><span className="ic c2"><Icon name="book" /></span>القرآن</h3>
        <div className="row between">
          <span>قريتي {arNum(info?.actual ?? 0)} من {arNum(info?.goal ?? 1)} {info?.covered ? '✓' : ''}</span>
          <button className="chip" onClick={() => { actions.addManual(1, day); toast('اتسجلت صفحة'); }}><Icon name="plus" size={14} /> صفحة من مصحف ورقي</button>
        </div>
      </section>

      <section className="rv">
        <h3><span className="ic c3"><Icon name="headphones" /></span>جزء الحفظ</h3>
        {cur && <p className="muted small">ربع الأسبوع: الربع {arNum(cur.n)} (الآيات {arNum(cur.from)}–{arNum(cur.to)})</p>}
        <div className="row wrap">
          <button className={'chip' + (rev?.hifz ? ' on' : '')} aria-pressed={!!rev?.hifz} onClick={() => actions.saveReview(day, { hifz: !rev?.hifz })}>حفظت أو راجعت</button>
          <button className={'chip' + (rev?.listened ? ' on' : '')} aria-pressed={!!rev?.listened} onClick={() => actions.saveReview(day, { listened: !rev?.listened })}>سمعت المحفوظ</button>
          <button className="chip" onClick={openHifz}>افتحي جزء الحفظ</button>
        </div>
      </section>

      <section className="rv">
        <h3><span className="ic c4"><Icon name="beads" /></span>الأذكار</h3>
        <div className="row wrap">
          {sections.map(s => {
            const ok = adhkarDone(adhkar, s.items) === s.items.length;
            return <span key={s.key} className={'chip' + (ok ? ' on' : '')}>{ok ? '✓ ' : ''}{s.title}</span>;
          })}
        </div>
      </section>

      <section className="rv">
        <h3><span className="ic c5"><Icon name="moon" /></span>قيام الليل</h3>
        <div className="row wrap">
          {([['qiyam', 'قيام'], ['tahajjud', 'تهجد'], ['witr', 'وتر']] as const).map(([k, l]) => (
            <button key={k} className={'chip' + (night[k] ? ' on' : '')} aria-pressed={!!night[k]} onClick={() => actions.setNight(day, { [k]: !night[k] })}>{l}</button>
          ))}
        </div>
      </section>

      <section className="rv">
        <h3><span className="ic c6"><Icon name="pen" /></span>كلمتين لنفسك</h3>
        <div className="field">
          <label htmlFor="best">أحلى حاجة عملتيها النهارده</label>
          <input id="best" type="text" value={best} onChange={e => setBest(e.target.value)} placeholder="مثلا: صليت الضحى" />
        </div>
        <div className="field" style={{ marginTop: 10 }}>
          <label htmlFor="tmr">نيتك لبكرة</label>
          <input id="tmr" type="text" value={tomorrow} onChange={e => setTomorrow(e.target.value)} placeholder="مثلا: أقرأ أذكار الصباح بدري" />
        </div>
      </section>

      <button className="btn primary block lg" onClick={() => { actions.saveReview(day, { best: best.trim(), tomorrow: tomorrow.trim(), saved: true }); setDone(true); }}>
        <Icon name="sparkle" />خلّصت مراجعة النهارده
      </button>
    </div>
  );
}
