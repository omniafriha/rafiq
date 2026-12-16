import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { Legend, PrayerTracker, Sheet, STATUS_LABEL } from '../components/ui';
import { toast, useReading } from '../hooks';
import { actions, exportJSON, importJSON, PrayerStatus, State, useStore } from '../store';
import { addDays, arNum, DayKey, gregorianLabel, parseKey, Period, PERIOD_LABEL, rangeKeys, shortLabel, startOfPeriod, weekday } from '../lib/date';
import { summarize } from '../lib/reading';
import { adhkarDone, periodRange, prayerDayTone, prayerSummary } from '../lib/stats';
import { PRAYERS, PRAYER_NAME } from '../lib/prayer';
import { MILESTONES } from '../lib/motivation';
import { section } from '../data/adhkar';
import { StreaksCard } from '../components/Streaks';

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export function Journey() {
  const [period, setPeriod] = useState<Period>('week');
  const [editDay, setEditDay] = useState<DayKey | null>(null);
  const r = useReading();
  const today = r.today;
  const startDate = useStore(s => s.startDate);
  const [pFrom, to] = periodRange(today, period);
  const from = pFrom < startDate ? startDate : pFrom; // don't count days before she started using Rafiq
  const prayers = useStore(s => s.prayers);
  const adhkar = useStore(s => s.adhkar);
  const night = useStore(s => s.night);
  const reading = useStore(s => s.reading);
  const rs = summarize(r.days, from, to);
  const ps = useMemo(() => prayerSummary(prayers, from, to), [prayers, from, to]);
  const days = rangeKeys(from, to);
  const morning = section('morning'), evening = section('evening');
  const mDone = days.filter(k => adhkarDone(adhkar[k], morning.items) === morning.items.length).length;
  const eDone = days.filter(k => adhkarDone(adhkar[k], evening.items) === evening.items.length).length;
  const nights = days.filter(k => { const n = night[k]; return n && (n.qiyam || n.tahajjud || n.witr || (n.rakaat ?? 0) > 0); }).length;

  return (
    <div>
      <header className="top"><div><h1>رحلتي</h1><p className="muted small">متابعة شخصية ليكي انتي بس. مش مقياس للقبول.</p></div></header>
      <StreaksCard />
      <div className="seg" style={{ margin: '12px 0' }}>
        {(Object.keys(PERIOD_LABEL) as Period[]).map(p => <button key={p} className={'chip' + (period === p ? ' on' : '')} onClick={() => setPeriod(p)}>{PERIOD_LABEL[p]}</button>)}
      </div>

      <section className="card">
        <div className="card-h"><h2><Icon name="book" />القرآن</h2><span className="muted small">{shortLabel(from)} – {shortLabel(to)}</span></div>
        <div className="stats">
          <div className="stat"><b>{arNum(rs.pages)}</b><span>صفحة قريتيها فعلًا</span></div>
          <div className="stat"><b>{arNum(rs.covered)} / {arNum(rs.totalDays)}</b><span>أيام الهدف اتغطّى فيها</span></div>
          <div className="stat"><b>{arNum(rs.readingDays)}</b><span>أيام فيها قراءة فعلية</span></div>
          <div className="stat"><b>{new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 1 }).format(rs.avg)}</b><span>متوسط الصفحات في اليوم</span></div>
          <div className="stat"><b>{arNum(r.streak)}</b><span>الاستمرار الحالي (يوم)</span></div>
          <div className="stat"><b>{arNum(r.longest)}</b><span>أطول استمرار (يوم)</span></div>
        </div>
        <p className="muted small" style={{ marginTop: 10 }}>إجمالي اللي قريتيه من أول ما بدأتي: {arNum(r.totalPages)} صفحة.</p>
        <MonthHeat today={today} kind="reading" />
      </section>

      <section className="card">
        <div className="card-h"><h2><Icon name="check" />الصلاة</h2><span className="muted small">اتسجّل {arNum(ps.recorded)} من {arNum(ps.slots)}</span></div>
        <div className="stackbar" aria-label="توزيع الصلوات المسجلة">
          {(['green', 'orange', 'red'] as PrayerStatus[]).map(st => <i key={st} style={{ width: `${pct(ps.counts[st], ps.recorded)}%`, background: `var(--${st})` }} />)}
        </div>
        <div className="stack small" style={{ marginTop: 10, gap: 4 }}>
          {(['green', 'orange', 'red'] as PrayerStatus[]).map(st => (
            <div key={st} className="row between"><span className="row" style={{ gap: 6 }}><i className="dot" style={{ background: `var(--${st})` }} />{STATUS_LABEL[st]}</span><b>{arNum(ps.counts[st])} ({arNum(pct(ps.counts[st], ps.recorded))}٪)</b></div>
          ))}
        </div>
        <h3 style={{ margin: '14px 0 8px' }}>كل صلاة لوحدها</h3>
        <div className="bars">
          {PRAYERS.map(p => {
            const x = ps.perPrayer[p];
            return (
              <div className="bar-row" key={p}>
                <span>{PRAYER_NAME[p]}</span>
                <div className="stackbar">{(['green', 'orange', 'red'] as PrayerStatus[]).map(st => <i key={st} style={{ width: `${pct(x[st], days.length)}%`, background: `var(--${st})` }} />)}</div>
                <span className="small muted">{arNum(x.recorded)}</span>
              </div>
            );
          })}
        </div>
        <Trend prayers={prayers} today={today} />
        <MonthHeat today={today} kind="prayer" onPick={setEditDay} />
        <p className="muted small" style={{ marginTop: 8 }}>اضغطي على أي يوم في التقويم عشان تعدّلي تسجيل صلواته.</p>
      </section>

      <section className="card">
        <div className="card-h"><h2><Icon name="beads" />الأذكار وقيام الليل</h2></div>
        <div className="stats">
          <div className="stat"><b>{arNum(mDone)} / {arNum(days.length)}</b><span>أيام كمّلتي فيها أذكار الصباح</span></div>
          <div className="stat"><b>{arNum(eDone)} / {arNum(days.length)}</b><span>أيام كمّلتي فيها أذكار المساء</span></div>
          <div className="stat"><b>{arNum(nights)}</b><span>ليالي فيها قيام</span></div>
        </div>
      </section>

      <section className="card">
        <div className="card-h"><h2><Icon name="star" />الإنجازات</h2></div>
        <div className="stack" style={{ gap: 8 }}>
          {MILESTONES.map(m => {
            const got = r.longest >= m.days;
            return (
              <div key={m.days} className="row" style={{ opacity: got ? 1 : .5 }}>
                <span className="num" style={{ width: 36, height: 36, borderRadius: 12, display: 'grid', placeItems: 'center', background: got ? 'var(--accent)' : 'var(--bg2)', color: got ? 'var(--on-accent)' : 'inherit' }}>{got ? '✓' : arNum(m.days)}</span>
                <div><b>{m.title}</b><p className="muted small">{got ? m.note : `${arNum(m.days)} يوم ورا بعض في الورد`}</p></div>
              </div>
            );
          })}
        </div>
      </section>

      <History entries={reading} />
      <Backup />

      <Sheet open={!!editDay} onClose={() => setEditDay(null)} title={editDay ? gregorianLabel(editDay) : ''}>
        {editDay && <PrayerTracker day={editDay} />}
      </Sheet>
    </div>
  );
}

function MonthHeat({ today, kind, onPick }: { today: DayKey; kind: 'reading' | 'prayer'; onPick?: (k: DayKey) => void }) {
  const [off, setOff] = useState(0);
  const r = useReading();
  const prayers = useStore(s => s.prayers);
  const { y, m } = parseKey(today);
  const first = (() => { const d = new Date(Date.UTC(y, m - 1 + off, 1)); return d.toISOString().slice(0, 10); })();
  const last = addDays((() => { const d = new Date(Date.UTC(y, m + off, 1)); return d.toISOString().slice(0, 10); })(), -1);
  const keys = rangeKeys(first, last);
  const lead = (weekday(first) + 1) % 7; // grid starts Saturday
  const rd = new Map(r.days.map(d => [d.date, d]));
  const monthName = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(first + 'T12:00:00Z'));
  return (
    <div style={{ marginTop: 14 }}>
      <div className="row between" style={{ marginBottom: 8 }}>
        <button className="icon-btn" onClick={() => setOff(off - 1)} aria-label="الشهر اللي فات"><Icon name="prev" /></button>
        <b>{monthName}</b>
        <button className="icon-btn" onClick={() => setOff(Math.min(0, off + 1))} disabled={off === 0} aria-label="الشهر اللي بعده"><Icon name="next" /></button>
      </div>
      <div className="heat">
        {['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map(d => <div key={d} className="head">{d}</div>)}
        {Array.from({ length: lead }, (_, i) => <div key={'b' + i} className="blank" />)}
        {keys.map(k => {
          let cls = '';
          if (k <= today) {
            if (kind === 'prayer') { const t = prayerDayTone(prayers[k]); cls = t === 'none' ? '' : t; }
            else { const d = rd.get(k); if (d) cls = d.actual >= 3 ? 'a3' : d.actual >= 2 ? 'a2' : d.actual >= 1 ? 'a1' : d.coveredBy === 'balance' ? 'bal' : ''; }
          }
          const day = parseKey(k).d;
          return onPick && k <= today
            ? <button key={k} className={cls} style={{ border: 0, aspectRatio: 1, borderRadius: 7 }} onClick={() => onPick(k)} aria-label={gregorianLabel(k)}>{arNum(day)}</button>
            : <div key={k} className={cls}>{arNum(day)}</div>;
        })}
      </div>
      {kind === 'prayer' ? <div style={{ marginTop: 8 }}><Legend /></div> : (
        <div className="legend" style={{ marginTop: 8 }}>
          <span className="row" style={{ gap: 5 }}><i className="dot" style={{ background: 'var(--accent)' }} />قراءة فعلية (أغمق = صفحات أكتر)</span>
          <span className="row" style={{ gap: 5 }}><i className="dot" style={{ background: 'var(--accent2)' }} />متغطّي من الرصيد</span>
        </div>
      )}
    </div>
  );
}

function Trend({ prayers, today }: { prayers: State['prayers']; today: DayKey }) {
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const end = addDays(startOfPeriod(today, 'week'), -7 * (7 - i) + 6);
    const start = addDays(end, -6);
    const s = prayerSummary(prayers, start, end > today ? today : end);
    return { start, s };
  });
  return (
    <div style={{ marginTop: 14 }}>
      <h3 style={{ marginBottom: 8 }}>آخر 8 أسابيع</h3>
      <div className="week" style={{ gridTemplateColumns: 'repeat(8, minmax(0,1fr))' }}>
        {weeks.map(({ start, s }) => (
          <div className="col" key={start}>
            <div className="pill" style={{ display: 'flex', flexDirection: 'column-reverse', overflow: 'hidden' }}>
              {(['green', 'orange', 'red'] as PrayerStatus[]).map(st => <span key={st} style={{ display: 'block', height: `${pct(s.counts[st], s.slots)}%`, background: `var(--${st})` }} />)}
            </div>
            <span className="muted" style={{ fontSize: 10.5 }}>{shortLabel(start)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function History({ entries }: { entries: { id: string; date: DayKey; pages: number; page?: number; source: string; ts: number }[] }) {
  const [all, setAll] = useState(false);
  const list = [...entries].sort((a, b) => b.ts - a.ts).slice(0, all ? 200 : 8);
  return (
    <section className="card">
      <div className="card-h"><h2><Icon name="list" />سجل القراءة</h2></div>
      {!list.length && <p className="empty">لسه مفيش قراءة متسجلة.</p>}
      <div className="list">
        {list.map(e => (
          <div className="li" key={e.id}>
            <span className="grow">{e.source === 'app' ? `صفحة ${arNum(e.page ?? 0)}` : `${arNum(e.pages)} ${e.pages === 1 ? 'صفحة' : 'صفحات'} من مصحف ورقي`}<br /><span className="muted small">{shortLabel(e.date)}</span></span>
            <button className="chip" onClick={() => { actions.removeEntry(e.id); toast('اتمسحت'); }}>امسحي</button>
          </div>
        ))}
      </div>
      {entries.length > 8 && !all && <button className="btn soft block" style={{ marginTop: 8 }} onClick={() => setAll(true)}>اعرضي الكل</button>}
    </section>
  );
}

function Backup() {
  const [txt, setTxt] = useState('');
  const [open, setOpen] = useState(false);
  const download = () => {
    const blob = new Blob([exportJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `rafiq-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (
    <section className="card">
      <div className="card-h"><h2><Icon name="download" />نسخة احتياطية</h2></div>
      <p className="muted small">بياناتك محفوظة على الموبايل ده بس دلوقتي. خدي نسخة كل فترة عشان لو غيرتي الموبايل.</p>
      <div className="row wrap" style={{ marginTop: 10 }}>
        <button className="btn primary grow" onClick={download}>نزّلي نسخة</button>
        <button className="btn grow" onClick={() => navigator.clipboard?.writeText(exportJSON()).then(() => toast('اتنسخت البيانات'), () => toast('مقدرتش أنسخ'))}>انسخيها</button>
        <button className="btn grow" onClick={() => setOpen(true)}>رجّعي نسخة</button>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="رجّعي نسخة احتياطية">
        <p className="small muted">الصقي هنا النسخة اللي نسختيها قبل كده، أو اختاري الملف. ده هيستبدل البيانات الحالية.</p>
        <input type="file" accept="application/json,.json" style={{ margin: '10px 0' }} onChange={e => { const f = e.target.files?.[0]; if (f) f.text().then(setTxt); }} />
        <textarea value={txt} onChange={e => setTxt(e.target.value)} placeholder="{ ... }" />
        <button className="btn primary block" style={{ marginTop: 10 }} onClick={() => { if (importJSON(txt)) { toast('رجعت البيانات ✓'); setOpen(false); } else toast('النسخة دي مش سليمة'); }}>رجّعيها</button>
      </Sheet>
    </section>
  );
}
