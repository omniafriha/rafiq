import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { PrayerTracker, Sheet } from '../components/ui';
import { toast, useNow } from '../hooks';
import { actions, useStore } from '../store';
import { addDays, dayKey, gregorianLabel, hijriLabel, timeLabel } from '../lib/date';
import { clockLabel, nextPrayer, PRAYER_NAME, PrayerSettings, timesFor } from '../lib/prayer';
import { buildICS, CalEvent, downloadICS, qiblaBearing } from '../lib/ics';
import { LocationPicker } from './Settings';

const ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export function Prayer() {
  const now = useNow(1000);
  const ps = useStore(s => s.settings.prayer);
  const bells = useStore(s => s.settings.bells);
  const today = dayKey(now);
  const [day, setDay] = useState(today);
  const [settings, setSettings] = useState(false);
  const [qibla, setQibla] = useState(false);
  const np = nextPrayer(now, today, ps);
  const t = timesFor(day, ps);
  const [h, m, s] = clockLabel(np.at.getTime() - now.getTime()).split(':');

  return (
    <div>
      <section className="card hero prayer-hero">
        <div className="row between">
          <button className="icon-btn on-hero" onClick={() => setSettings(true)} aria-label="إعدادات المواقيت"><Icon name="gear" /></button>
          <div className="center"><h2>مواقيت الصلاة</h2><p className="small" style={{ opacity: .85 }}>{ps.city}</p></div>
          <button className="icon-btn on-hero" onClick={() => setQibla(true)} aria-label="اتجاه القبلة"><Icon name="kaaba" /></button>
        </div>
        <p className="center" style={{ marginTop: 18, fontWeight: 600, opacity: .9 }}>باقي على أذان {PRAYER_NAME[np.key]}</p>
        <div className="clock" dir="ltr"><b>{h}:{m}</b><small>{s}</small></div>
      </section>

      <div className="daynav">
        <button className="icon-btn" onClick={() => setDay(addDays(day, 1))} aria-label="اليوم اللي بعده"><Icon name="prev" /></button>
        <button className="center grow" style={{ background: 'none', border: 0, color: 'inherit' }} onClick={() => setDay(today)}>
          <b>{day === today ? 'النهارده، ' : ''}{gregorianLabel(day)}</b><br /><span className="small muted">{hijriLabel(day)}</span>
        </button>
        <button className="icon-btn" onClick={() => setDay(addDays(day, -1))} aria-label="اليوم اللي قبله"><Icon name="next" /></button>
      </div>

      <section className="card ptimes">
        {ORDER.map(k => {
          const isNext = day === today && k === np.key;
          return (
            <div key={k} className={'prow2' + (isNext ? ' now' : '')}>
              <span className="grow">{PRAYER_NAME[k]}</span>
              <b dir="ltr">{timeLabel(t[k])}</b>
              <button className={'bell' + (bells[k] ? ' on' : '')} aria-pressed={bells[k]} aria-label={'تنبيه ' + PRAYER_NAME[k]} onClick={() => actions.settings({ bells: { ...bells, [k]: !bells[k] } })}>
                <Icon name={bells[k] ? 'bell' : 'belloff'} />
              </button>
            </div>
          );
        })}
        <button className="btn soft block" style={{ marginTop: 12 }} onClick={() => exportPrayerAlarms(ps, bells)}><Icon name="bell" />ضيفي التنبيهات على التقويم</button>
        <p className="muted small" style={{ marginTop: 6 }}>بتتضاف تنبيهات ٣٠ يوم للصلوات اللي جرسها مفتوح بس. بعد ٣٠ يوم اضغطي تاني عشان تجدديها.</p>
      </section>

      {day <= today && (
        <section className="card">
          <div className="card-h"><h2><span className="ic c1"><Icon name="check" /></span>صلواتي {day === today ? 'النهارده' : 'في اليوم ده'}</h2></div>
          <PrayerTracker day={day} />
        </section>
      )}

      <Sheet open={settings} onClose={() => setSettings(false)} title="إعدادات مواقيت الصلاة"><LocationPicker /></Sheet>
      <Sheet open={qibla} onClose={() => setQibla(false)} title="اتجاه القبلة"><Qibla lat={ps.lat} lng={ps.lng} /></Sheet>
    </div>
  );
}

export function exportPrayerAlarms(ps: PrayerSettings, bells: Record<string, boolean>) {
  const events: CalEvent[] = [];
  const start = dayKey();
  for (let i = 0; i < 30; i++) {
    const k = addDays(start, i);
    const t = timesFor(k, ps);
    for (const p of ORDER) if (bells[p]) events.push({ uid: `p-${p}-${k}`, title: `${p === 'sunrise' ? '' : 'أذان '}${PRAYER_NAME[p]}`, start: t[p], minutes: 5 });
  }
  if (!events.length) { toast('افتحي جرس صلاة واحدة على الأقل'); return; }
  downloadICS('rafiq-prayers.ics', buildICS(events));
  toast('افتحي الملف واختاري «إضافة الكل» للتقويم');
}

function Qibla({ lat, lng }: { lat: number; lng: number }) {
  const bearing = qiblaBearing(lat, lng);
  const [heading, setHeading] = useState<number | null>(null);
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!asked) return;
    const f = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      const hd = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null);
      if (hd !== null && hd !== undefined) setHeading(hd);
    };
    window.addEventListener('deviceorientationabsolute' as any, f);
    window.addEventListener('deviceorientation', f);
    return () => { window.removeEventListener('deviceorientationabsolute' as any, f); window.removeEventListener('deviceorientation', f); };
  }, [asked]);
  const start = async () => {
    const D = DeviceOrientationEvent as any;
    try { if (typeof D?.requestPermission === 'function' && (await D.requestPermission()) !== 'granted') { toast('محتاجين إذن البوصلة'); return; } } catch { /* ignore */ }
    setAsked(true);
  };
  const rot = heading === null ? bearing : bearing - heading;
  const aligned = heading !== null && Math.abs(((rot % 360) + 540) % 360 - 180) < 5;
  return (
    <div className="stack center">
      <div className={'compass' + (aligned ? ' ok' : '')}>
        <span className="n" style={{ transform: `rotate(${heading === null ? 0 : -heading}deg)` }}>ش</span>
        <div className="needle" style={{ transform: `rotate(${rot}deg)` }}><Icon name="kaaba" size={30} /></div>
      </div>
      <p><b>{Math.round(bearing)}°</b> من الشمال (مع عقارب الساعة)</p>
      {heading === null
        ? <><button className="btn primary" onClick={start}>شغّلي البوصلة</button><p className="muted small">حطي الموبايل مفرود على إيدك. لو البوصلة مش شغالة، وجّهي الموبايل للشمال واتجهي بالزاوية اللي فوق.</p></>
        : <p className={aligned ? '' : 'muted'}>{aligned ? 'إنتي في اتجاه القبلة ✓' : 'لفّي لحد ما الكعبة تبقى فوق'}</p>}
    </div>
  );
}
