import { useMemo, useState } from 'react';
import { StartPicker } from './Settings';
import { Icon } from '../components/Icon';
import { PrayerTracker, Progress, Sheet } from '../components/ui';
import { useNow, useReading, toast } from '../hooks';
import { actions, DashCard, useStore } from '../store';
import { addDays, arNum, dayKey, gregorianLabel, hijriLabel, shortLabel, timeLabel, weekday } from '../lib/date';
import { countdownLabel, nextPrayer, PRAYER_NAME, timesFor } from '../lib/prayer';
import { motivation, nextMilestone } from '../lib/motivation';
import { ADHKAR } from '../data/adhkar';
import { adhkarDone } from '../lib/stats';
import { cardFor, KIND_LABEL } from '../data/learning';
import { BAQARAH_QUARTERS, currentQuarter, memorized, planWeek } from '../lib/hifz';
import { cairoHHMM } from '../lib/date';
import { reviewDue } from '../lib/review';
import { useWird } from './Wird';
import { StreaksCard } from '../components/Streaks';

export interface Nav { go: (tab: string, opt?: { page?: number; section?: string }) => void; openSettings: () => void; openReview: () => void }

export function Home({ nav }: { nav: Nav }) {
  const dash = useStore(s => s.settings.dashboard);
  const hOff = useStore(s => s.settings.hijriOffset);
  const r = useReading();
  const today = r.today;
  const cards: Record<DashCard, JSX.Element> = {
    streaks: <StreaksCard key="streaks" more={() => nav.go('journey')} open={k => k === 'quran' ? nav.go('wird') : k === 'prayer' ? nav.go('prayer') : nav.go('adhkar', { section: k })} />,
    prayer: <div key="prayer" onClick={() => nav.go('prayer')} style={{ cursor: 'pointer' }}><NextPrayerCard /></div>,
    tracker: (
      <section className="card" key="tracker">
        <div className="card-h"><h2><span className="ic c1"><Icon name="check" /></span>صلواتي النهارده</h2><button className="chip" onClick={() => nav.go('journey')}>الإحصائيات</button></div>
        <PrayerTracker day={today} />
      </section>
    ),
    quran: <QuranCard key="quran" nav={nav} />,
    hifz: <HifzCard key="hifz" nav={nav} />,
    adhkar: <AdhkarCard key="adhkar" nav={nav} />,
    night: <NightCard key="night" />,
    week: <WeekCard key="week" />,
    learn: (
      <section className="card" key="learn">
        <div className="card-h"><h2><span className="ic c3"><Icon name="learn" /></span>اتعلم كل يوم</h2></div>
        <p className="muted">بطاقة النهارده: {KIND_LABEL[cardFor(today).kind]}، بمصدرها. ومعاها قصص الأنبياء ودفتر التدبر.</p>
        <button className="btn soft block" style={{ marginTop: 10 }} onClick={() => nav.go('learn')}>افتحي بطاقة النهارده</button>
      </section>
    ),
  };
  return (
    <div>
      <header className="top">
        <div>
          <h1>رحلتي اليوم</h1>
          <p className="muted small">{gregorianLabel(today)}</p>
          <p className="muted small">{hijriLabel(today, hOff)}</p>
        </div>
        <button className="icon-btn" onClick={nav.openSettings} aria-label="الإعدادات"><Icon name="gear" /></button>
      </header>
      <p className="note motive" style={{ marginBottom: 12 }}><Icon name="sparkle" size={18} />{motivation(r.streak, r.daysSinceLast, !!r.todayInfo?.covered)}</p>
      <ReviewBanner nav={nav} />
      {dash.order.filter(c => !dash.hidden.includes(c)).map(c => cards[c])}
      <button className="btn soft block" style={{ marginTop: 14 }} onClick={nav.openReview}><Icon name="pen" />مراجعة يومي: عملت إيه النهارده؟</button>
      <p className="center muted small" style={{ marginTop: 18 }}>الاستمرار أهم من الكمال. وكل يوم فرصة لبداية جديدة.</p>
    </div>
  );
}

function NextPrayerCard() {
  const now = useNow(1000);
  const ps = useStore(s => s.settings.prayer);
  const today = dayKey(now);
  const np = nextPrayer(now, today, ps);
  const t = timesFor(today, ps);
  const order = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
  return (
    <section className="card hero" aria-live="polite">
      <div className="row between">
        <div>
          <p className="muted small">الصلاة القادمة</p>
          <h2 style={{ fontSize: 24 }}>{PRAYER_NAME[np.key]}</h2>
        </div>
        <div className="row small" style={{ gap: 4, opacity: .85 }}><Icon name="pin" size={16} />{ps.city}</div>
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>متبقي</p>
      <div className="big-time">{countdownLabel(np.at.getTime() - now.getTime())}</div>
      <p className="muted small">الأذان {timeLabel(np.at)}</p>
      <div className="times">
        {order.map(k => (
          <div key={k} className={k === np.key ? 'now' : ''}><span>{PRAYER_NAME[k]}</span><b>{timeLabel(t[k])}</b></div>
        ))}
      </div>
    </section>
  );
}

function QuranCard({ nav }: { nav: Nav }) {
  const r = useReading();
  const w = useWird();
  const carry = useStore(s => s.settings.carryForward);
  const t = r.todayInfo;
  const goal = t?.goal ?? 1;
  const actual = t?.actual ?? 0;
  const ms = nextMilestone(r.streak);
  const [start, setStart] = useState(false);
  return (
    <section className="card">
      <div className="card-h"><h2><span className="ic c2"><Icon name="book" /></span>وردي من القرآن</h2><span className="chip">{r.streak ? `${arNum(r.streak)} يوم ورا بعض` : 'نبدأ النهارده'}</span></div>
      <div className="row between small"><span>قرأتي النهارده</span><b>{arNum(actual)} من {arNum(goal)} {goal === 1 ? 'صفحة' : 'صفحات'}</b></div>
      <div style={{ margin: '8px 0 10px' }}><Progress value={t?.covered ? 1 : actual / goal} /></div>
      {t?.coveredBy === 'balance' && <p className="small" style={{ color: 'var(--accent2)' }}>هدف النهارده متغطّي من رصيد القراءة الزيادة. لسه تقدري تقري لو حابة.</p>}
      {t?.coveredBy === 'reading' && actual > goal && <p className="small">ما شاء الله، قريتي {arNum(actual - goal)} زيادة عن الهدف.</p>}
      {carry && (
        <p className="muted small">رصيد القراءة الزيادة: {arNum(t?.balanceAfter ?? 0)} {(t?.balanceAfter ?? 0) === 1 ? 'صفحة' : 'صفحات'} (بتغطي أيام جاية لو حبيتي، ومش بتتحسب قراءة فعلية)</p>
      )}
      {ms && <p className="muted small">الإنجاز الجاي: {ms.title} (فاضل {arNum(ms.days - r.streak)})</p>}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn primary grow" onClick={() => nav.go('wird')}><Icon name="book" />ورد اليوم: صفحة {arNum(w.from)}{w.to > w.from ? `–${arNum(w.to)}` : ''}</button>
        <button className="btn" onClick={() => { actions.addManual(1); toast('اتسجلت صفحة من مصحف ورقي'); }} aria-label="سجلي صفحة قريتيها من مصحف ورقي"><Icon name="plus" />ورقي</button>
      </div>
      <button className="linkish" style={{ marginTop: 10 }} onClick={() => setStart(true)}>عايزة أبدأ من سورة تانية؟</button>
      <Sheet open={start} onClose={() => setStart(false)} title="بداية الورد"><StartPicker onPicked={() => { setStart(false); nav.go('wird'); }} /></Sheet>
    </section>
  );
}

function AdhkarCard({ nav }: { nav: Nav }) {
  const today = dayKey();
  const rec = useStore(s => s.adhkar[today]);
  const list = ['morning', 'evening', 'afterPrayer', 'sleep'].map(k => ADHKAR.find(s => s.key === k)!);
  return (
    <section className="card">
      <div className="card-h"><h2><span className="ic c4"><Icon name="beads" /></span>الأذكار</h2></div>
      <div className="stack" style={{ gap: 10 }}>
        {list.map(s => {
          const done = adhkarDone(rec, s.items);
          return (
            <button key={s.key} className="btn soft block" style={{ justifyContent: 'space-between', borderRadius: 16 }} onClick={() => nav.go('adhkar', { section: s.key })}>
              <span>{s.title}</span>
              <span className="small muted">{done === s.items.length ? 'تمّت ✓' : `${arNum(done)} / ${arNum(s.items.length)}`}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function NightCard() {
  const today = dayKey();
  const rec = useStore(s => s.night[today]) ?? {};
  const items: [keyof typeof rec, string][] = [['qiyam', 'قيام'], ['tahajjud', 'تهجد'], ['witr', 'وتر']];
  return (
    <section className="card">
      <div className="card-h"><h2><span className="ic c5"><Icon name="moon" /></span>قيام الليل</h2><span className="muted small">اختياري</span></div>
      <div className="row wrap">
        {items.map(([k, l]) => (
          <button key={k} className={'chip' + (rec[k] ? ' on' : '')} aria-pressed={!!rec[k]} onClick={() => actions.setNight(today, { [k]: !rec[k] })}>{l}</button>
        ))}
        <label className="row small" style={{ gap: 6 }}>
          ركعات
          <input type="number" min={0} max={40} inputMode="numeric" style={{ width: 80, minHeight: 40 }} value={rec.rakaat ?? ''} onChange={e => actions.setNight(today, { rakaat: e.target.value === '' ? undefined : Math.max(0, +e.target.value) })} />
        </label>
      </div>
    </section>
  );
}

function WeekCard() {
  const r = useReading();
  const days = useMemo(() => {
    const m = new Map(r.days.map(d => [d.date, d]));
    return Array.from({ length: 7 }, (_, i) => addDays(r.today, i - 6)).map(k => ({ k, d: m.get(k) }));
  }, [r]);
  const names = ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];
  return (
    <section className="card">
      <div className="card-h"><h2><span className="ic c6"><Icon name="chart" /></span>آخر 7 أيام</h2><span className="muted small">{shortLabel(days[0].k)} – {shortLabel(r.today)}</span></div>
      <div className="week">
        {days.map(({ k, d }) => {
          const v = d ? (d.covered ? 1 : Math.min(1, d.actual / d.goal)) : 0;
          return (
            <div className="col" key={k}>
              <div className={'pill' + (d?.coveredBy === 'balance' ? ' bal' : '')} title={d ? `${d.actual} صفحة` : ''}><i style={{ height: `${v * 100}%` }} /></div>
              <span className={k === r.today ? 'today' : 'muted'}>{names[weekday(k)]}</span>
            </div>
          );
        })}
      </div>
      <div className="legend" style={{ marginTop: 10 }}>
        <span className="row" style={{ gap: 5 }}><i className="dot" style={{ background: 'var(--accent)' }} />قراءة فعلية</span>
        <span className="row" style={{ gap: 5 }}><i className="dot" style={{ background: 'var(--accent2)' }} />متغطّي من الرصيد</span>
      </div>
    </section>
  );
}

function ReviewBanner({ nav }: { nav: Nav }) {
  const now = useNow(30000);
  const today = dayKey(now);
  const time = useStore(s => s.settings.reviewTime);
  const saved = useStore(s => s.reviews[today]?.saved);
  if (!reviewDue(cairoHHMM(now), time)) return null;
  if (saved) {
    return (
      <section className="card review-done">
        <div className="row"><span className="ic c1"><Icon name="check" /></span><div><b>خلّصتي مراجعة النهارده</b><p className="muted small">تصبحي على خير، وبكرة إن شاء الله أحسن.</p></div></div>
      </section>
    );
  }
  return (
    <section className="card hero luxe review-call">
      <span className="badge-gold">الساعة {time === '22:00' ? '١٠' : time} بالليل</span>
      <h2 style={{ fontSize: 23, marginTop: 10 }}>عملتي إيه النهارده؟</h2>
      <p style={{ opacity: .9 }}>املي الخانات في دقيقة. وبكرة أكيد هيكون أحسن بإذن الله.</p>
      <button className="btn gold block" style={{ marginTop: 12 }} onClick={nav.openReview}><Icon name="pen" />املي مراجعة اليوم</button>
    </section>
  );
}

function HifzCard({ nav }: { nav: Nav }) {
  const h = useStore(s => s.hifz);
  const cur = currentQuarter(h);
  const n = memorized(h).length;
  const week = Math.max(1, planWeek(h, dayKey()));
  return (
    <section className="card">
      <div className="card-h"><h2><span className="ic c3"><Icon name="headphones" /></span>جزء الحفظ</h2><span className="chip gold-chip">الأسبوع {arNum(week)}</span></div>
      {cur
        ? <p>ربع الأسبوع: <b>الربع {arNum(cur.n)}</b> من سورة البقرة (الآيات {arNum(cur.from)}–{arNum(cur.to)})</p>
        : <p><b>ختمتي حفظ البقرة</b> ما شاء الله 🌟</p>}
      <div className="row between small" style={{ marginTop: 8 }}><span className="muted">اللي اتحفظ</span><b>{arNum(n)} من {arNum(BAQARAH_QUARTERS.length)} ربع</b></div>
      <div style={{ margin: '8px 0 12px' }}><Progress value={n / BAQARAH_QUARTERS.length} /></div>
      <button className="btn primary block" onClick={() => nav.go('hifz')}><Icon name="headphones" />افتحي جزء الحفظ واسمعي</button>
    </section>
  );
}
