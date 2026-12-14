import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/ui';
import { toast, useReading } from '../hooks';
import { actions, AlarmKey, useStore } from '../store';
import { arNum, dayKey } from '../lib/date';
import { loadQuran, SURAHS, Verse } from '../lib/quran';
import { buildICS, CalEvent, downloadICS } from '../lib/ics';
import { adhkarHistory } from '../lib/stats';
import { memorized } from '../lib/hifz';
import { MAIN_SECTIONS, section } from '../data/adhkar';
import { useWird, WirdList } from './Wird';
import { exportPrayerAlarms } from './Prayer';
import type { Nav } from './Home';

const ALARMS: { key: AlarmKey; title: string; body: string; icon: string; rrule: string }[] = [
  { key: 'wird', title: 'ورد القرآن اليومي', body: 'وقت وردك من القرآن', icon: 'book', rrule: 'FREQ=DAILY' },
  { key: 'morning', title: 'أذكار الصباح', body: 'وقت أذكار الصباح', icon: 'sun', rrule: 'FREQ=DAILY' },
  { key: 'evening', title: 'أذكار المساء', body: 'وقت أذكار المساء', icon: 'moon', rrule: 'FREQ=DAILY' },
  { key: 'mulk', title: 'سورة الملك', body: 'سورة الملك قبل النوم، المانعة من عذاب القبر', icon: 'bell', rrule: 'FREQ=DAILY' },
  { key: 'baqarah', title: 'سورة البقرة', body: 'وقت سورة البقرة', icon: 'bell', rrule: 'FREQ=DAILY' },
  { key: 'kahf', title: 'سورة الكهف (كل جمعة)', body: 'سورة الكهف يوم الجمعة', icon: 'bell', rrule: 'FREQ=WEEKLY;BYDAY=FR' },
];

export function More({ nav }: { nav: Nav }) {
  const w = useWird();
  const r = useReading();
  const k = useStore(s => s.khatma);
  const alarms = useStore(s => s.settings.alarms);
  const ps = useStore(s => s.settings.prayer);
  const bells = useStore(s => s.settings.bells);
  const bookmarks = useStore(s => s.bookmarks);
  const saved = useStore(s => s.saved);
  const adhkar = useStore(s => s.adhkar);
  const hifz = useStore(s => s.hifz);
  const [list, setList] = useState<'prev' | 'next' | null>(null);
  const [sheet, setSheet] = useState<'marks' | 'verses' | 'khatma' | null>(null);
  const [data, setData] = useState<Verse[][] | null>(null);
  useEffect(() => { loadQuran().then(setData).catch(() => {}); }, []);
  const ah = adhkarHistory(adhkar, MAIN_SECTIONS.map(section));
  const openPage = (p: number) => nav.go('quran', { page: p });

  const exportAlarms = () => {
    const ev: CalEvent[] = ALARMS.filter(a => alarms[a.key].on).map(a => ({ uid: 'a-' + a.key, title: a.title, body: a.body + ' · رفيق', start: { hhmm: alarms[a.key].time }, rrule: a.rrule }));
    if (!ev.length) { toast('شغّلي منبه واحد على الأقل'); return; }
    downloadICS('rafiq-reminders.ics', buildICS(ev));
    toast('افتحي الملف واختاري «إضافة الكل» للتقويم');
  };

  const Row = ({ icon, label, badge, onClick }: { icon: string; label: string; badge?: string; onClick: () => void }) => (
    <button className="mrow" onClick={onClick}><Icon name={icon} /><span className="grow">{label}</span>{badge && <span className="badge">{badge}</span>}<Icon name="next" size={18} /></button>
  );

  return (
    <div>
      <header className="top"><h1>المزيد</h1><button className="icon-btn" onClick={nav.openSettings} aria-label="الإعدادات"><Icon name="gear" /></button></header>

      <Group title="الختمة الحالية">
        <Row icon="next" label="الأوراد السابقة" badge={arNum(w.prev)} onClick={() => setList('prev')} />
        <Row icon="prev" label="الأوراد القادمة" badge={arNum(w.left)} onClick={() => setList('next')} />
      </Group>

      <Group title="المصحف">
        <Row icon="bookmark" label="الفواصل" badge={bookmarks.length ? arNum(bookmarks.length) : undefined} onClick={() => setSheet('marks')} />
        <Row icon="star" label="آيات مفضلة" badge={saved.length ? arNum(saved.length) : undefined} onClick={() => setSheet('verses')} />
        <Row icon="headphones" label="جزء الحفظ" onClick={() => nav.go('hifz')} />
      </Group>

      <Group title="سنن قرآنية">
        {[18, 67, 2].map(n => <Row key={n} icon="book" label={'سورة ' + SURAHS[n - 1].name} onClick={() => openPage(SURAHS[n - 1].page)} />)}
      </Group>

      <Group title="الإعدادات">
        <AlarmRow k="wird" />
        <Row icon="plus" label="بدء ختمة جديدة" onClick={() => setSheet('khatma')} />
      </Group>

      <Group title="مواقيت الصلاة">
        <Row icon="mosque" label="إعدادات مواقيت الصلاة" onClick={() => nav.go('prayer')} />
        <Row icon="kaaba" label="اتجاه القبلة" onClick={() => nav.go('prayer')} />
        <Row icon="bell" label="تنبيهات الصلاة على التقويم" onClick={() => exportPrayerAlarms(ps, bells)} />
      </Group>

      <Group title="منبهات الأذكار"><AlarmRow k="morning" /><AlarmRow k="evening" /></Group>
      <Group title="منبهات السنن"><AlarmRow k="mulk" /><AlarmRow k="baqarah" /><AlarmRow k="kahf" /></Group>
      <button className="btn primary block" onClick={exportAlarms}><Icon name="bell" />ضيفي المنبهات المفتوحة على تقويم الموبايل</button>
      <p className="muted small" style={{ margin: '6px 4px 14px' }}>المتصفح مش بيقدر يرن والتطبيق مقفول، فبنضيف المنبهات على تقويم موبايلك وهو اللي يفكّرك كل يوم. لو غيرتي وقت، اضغطي تاني وامسحي القديم من التقويم.</p>

      <Group title="إحصائيات">
        <Stat label="عدد الختمات" value={k.finished.length ? arNum(k.finished.length) : '-'} />
        <Stat label="صفحات قريتيها" value={arNum(r.totalPages)} />
        <Stat label="أطول مدة ورا بعض في الورد" value={`${arNum(r.longest)} يوم`} />
        <Stat label="مرات إتمام الأذكار" value={arNum(ah.completions)} />
        <Stat label="أيام الأذكار" value={arNum(ah.days.length)} />
        <Stat label="أرباع محفوظة" value={arNum(memorized(hifz).length)} />
        <Row icon="chart" label="كل الإحصائيات (رحلتي)" onClick={() => nav.go('journey')} />
      </Group>

      <Group title="حاجات تانية">
        <Row icon="learn" label="اتعلم كل يوم وقصص الأنبياء" onClick={() => nav.go('learn')} />
        <Row icon="pen" label="مراجعة يومي" onClick={nav.openReview} />
        <Row icon="gear" label="الإعدادات العامة والشكل" onClick={nav.openSettings} />
      </Group>

      <WirdList kind={list} onClose={() => setList(null)} data={data} openPage={openPage} />
      <Sheet open={sheet === 'marks'} onClose={() => setSheet(null)} title="الفواصل">
        <div className="list">
          {!bookmarks.length && <p className="empty">لسه مفيش فواصل. اضغطي على أيقونة العلامة فوق أي صفحة في المصحف.</p>}
          {[...bookmarks].sort((a, b) => b.ts - a.ts).map(b => (
            <button key={b.page} onClick={() => { setSheet(null); openPage(b.page); }}>
              <span className="num"><Icon name="bookmark" size={18} /></span>
              <span className="grow">صفحة {arNum(b.page)}<br /><span className="muted small">{new Date(b.ts).toLocaleDateString('ar-EG')}</span></span>
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={sheet === 'verses'} onClose={() => setSheet(null)} title="آيات مفضلة">
        <div className="list">
          {!saved.length && <p className="empty">لسه مفيش آيات. في المصحف اضغطي على أي آية واختاري «احفظيها».</p>}
          {saved.map(v => (
            <button key={v.s + ':' + v.a} onClick={() => { setSheet(null); openPage(v.page); }}>
              <span className="num"><Icon name="star" size={18} /></span>
              <span className="grow">سورة {SURAHS[v.s - 1].name}، آية {arNum(v.a)}{v.note && <><br /><span className="muted small">{v.note}</span></>}</span>
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={sheet === 'khatma'} onClose={() => setSheet(null)} title="بدء ختمة جديدة"><NewKhatma done={() => setSheet(null)} /></Sheet>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mgroup"><h3>{title}</h3><div className="mlist">{children}</div></section>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="mrow"><span className="grow">{label}</span><b>{value}</b></div>;
}

function AlarmRow({ k }: { k: AlarmKey }) {
  const a = useStore(s => s.settings.alarms[k]);
  const meta = ALARMS.find(x => x.key === k)!;
  return (
    <>
      <div className="mrow">
        <Icon name={meta.icon} /><span className="grow">منبه {meta.title}</span>
        <button className={'toggle' + (a.on ? ' on' : '')} role="switch" aria-checked={a.on} aria-label={'منبه ' + meta.title} onClick={() => actions.setAlarm(k, { on: !a.on })} />
      </div>
      <label className={'mrow sub'} style={{ opacity: a.on ? 1 : .55 }}>
        <Icon name="clock" /><span className="grow">الوقت</span>
        <input type="time" value={a.time} onChange={e => actions.setAlarm(k, { time: e.target.value })} />
      </label>
    </>
  );
}

function NewKhatma({ done }: { done: () => void }) {
  const [s, setS] = useState(1);
  const start = (page: number) => { actions.newKhatma(page, dayKey()); toast('بدأت ختمة جديدة. ربنا يعينك ويتقبل'); done(); };
  return (
    <div className="stack">
      <p className="muted small">الختمة الحالية هتتلغي (من غير ما تتحسب) والورد هيبدأ من المكان اللي تختاريه. الصفحات اللي قريتيها قبل كده بتفضل متسجلة.</p>
      <button className="btn primary block" onClick={() => start(1)}>ابدئي من أول المصحف (الفاتحة)</button>
      <div className="field">
        <label htmlFor="nk-surah">أو من سورة</label>
        <select id="nk-surah" value={s} onChange={e => setS(+e.target.value)}>
          {SURAHS.map(x => <option key={x.n} value={x.n}>{arNum(x.n)}. سورة {x.name}</option>)}
        </select>
      </div>
      <button className="btn" onClick={() => start(SURAHS[s - 1].page)}>ابدئي من سورة {SURAHS[s - 1].name}</button>
    </div>
  );
}
