import { ReactNode, useEffect } from 'react';
import { Icon, PrayerIcon } from './Icon';
import { actions, PrayerStatus, useStore } from '../store';
import { DayKey } from '../lib/date';
import { PRAYERS, PRAYER_NAME } from '../lib/prayer';

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="grab" />
        {title && (
          <div className="row between" style={{ marginBottom: 12 }}>
            <h2>{title}</h2>
            <button className="icon-btn" onClick={onClose} aria-label="إغلاق"><Icon name="close" /></button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <div className="switch">
      <div>
        <div className="lbl">{label}</div>
        {hint && <div className="muted small">{hint}</div>}
      </div>
      <button className={'toggle' + (on ? ' on' : '')} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
    </div>
  );
}

export const STATUS_LABEL: Record<PrayerStatus, string> = {
  green: 'في وقتها بتأنٍ',
  orange: 'في وقتها على عجلة',
  red: 'بعد خروج الوقت',
};
const SHORT: Record<PrayerStatus, string> = { green: 'بتأنٍ', orange: 'على عجلة', red: 'بعد الوقت' };

export function PrayerTracker({ day }: { day: DayKey }) {
  const rec = useStore(s => s.prayers[day]);
  const sun = useStore(s => s.sunnah[day]);
  return (
    <div className="ptrack">
      {PRAYERS.map(p => (
        <div className="prow" key={p}>
          <div className="pname">{PRAYER_NAME[p]}</div>
          <div className="pbtns" role="radiogroup" aria-label={'صلاة ' + PRAYER_NAME[p]}>
            {(['green', 'orange', 'red'] as PrayerStatus[]).map(st => {
              const on = rec?.[p] === st;
              return (
                <button key={st} role="radio" aria-checked={on} aria-label={STATUS_LABEL[st]}
                  className={`pbtn ${st}${on ? ' on' : ''}`}
                  onClick={() => actions.setPrayer(day, p, on ? null : st)}>
                  <PrayerIcon status={st} /><span>{SHORT[st]}</span>
                </button>
              );
            })}
          </div>
          <button className={'sunnah' + (sun?.[p] ? ' on' : '')} aria-pressed={!!sun?.[p]} aria-label={'صليتي سنة ونوافل ' + PRAYER_NAME[p] + '؟'}
            onClick={() => actions.setSunnah(day, p, sun?.[p] ? null : true)}>
            <Icon name={sun?.[p] ? 'check' : 'plus'} size={16} /><span>سنة</span>
          </button>
        </div>
      ))}
      <p className="muted small">زرار «سنة» جنب كل صلاة عشان تسجلي إنك صليتي السنة أو النوافل بتاعتها.</p>
      <p className="muted small">اضغطي تاني على نفس الاختيار لو عايزة تشيليه. الألوان دي لمتابعتك الشخصية بس، ومش مقياس للقبول أو الإخلاص.</p>
    </div>
  );
}

export function Legend() {
  return (
    <div className="legend">
      <span className="row" style={{ gap: 5 }}><i className="dot" style={{ background: 'var(--green)' }} />{STATUS_LABEL.green}</span>
      <span className="row" style={{ gap: 5 }}><i className="dot" style={{ background: 'var(--orange)' }} />{STATUS_LABEL.orange}</span>
      <span className="row" style={{ gap: 5 }}><i className="dot" style={{ background: 'var(--red)' }} />{STATUS_LABEL.red}</span>
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  return <div className="progress" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} /></div>;
}

/** A compact bar of counters, like "🔥 ٢ يوم | ✓ ١١١ إتمام | ٦ رجب". */
export function StatsBar({ items }: { items: { icon: string; value: string; label?: string }[] }) {
  return (
    <div className="statsbar">
      {items.map((it, i) => (
        <span key={i} className="st"><Icon name={it.icon} size={16} /><b>{it.value}</b>{it.label && <span>{it.label}</span>}</span>
      ))}
    </div>
  );
}
