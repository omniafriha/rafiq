import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { Progress, Sheet, StatsBar } from '../components/ui';
import { celebrate } from '../components/Celebrate';
import { toast, useReading } from '../hooks';
import { actions, useStore } from '../store';
import { arNum } from '../lib/date';
import { juzOfPage, loadQuran, SURAHS, TOTAL_PAGES, Verse } from '../lib/quran';
import { currentWird } from '../lib/wird';
import { GoalPicker, StartPicker } from './Settings';

const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
export function juzName(n: number): string {
  if (n <= 10) return 'الجزء ' + ORD[n - 1];
  if (n === 20) return 'الجزء العشرون';
  if (n === 30) return 'الجزء الثلاثون';
  const tens = n < 20 ? 'عشر' : 'والعشرون';
  const one = n % 10 === 1 ? (n < 20 ? 'الحادي' : 'الحادي') : ORD[(n % 10) - 1];
  return `الجزء ${one} ${tens}`;
}

export function useWird() {
  const k = useStore(s => s.khatma);
  const r = useReading();
  return currentWird(k.pos, r.todayInfo?.goal ?? 1, k.from);
}

/** Moves the khatma on and celebrates. Shared by the wird page and the mushaf. */
export function finishWird(from: number, to: number) {
  const res = actions.finishWird(from, to);
  if (res === 'khatma') celebrate({ title: 'ختمتي القرآن! 🌟', body: 'ما شاء الله تبارك الله. ربنا يتقبل منك ويجعله شفيعًا لكِ. هنبدأ ختمة جديدة من الفاتحة.', emoji: '📖' });
  else toast('ربنا يتقبل. ده الورد اللي بعده ✓');
}

const surahName = (n: number) => SURAHS[n - 1]?.name ?? '';

export function Wird({ openPage }: { openPage: (p: number) => void }) {
  const w = useWird();
  const r = useReading();
  const k = useStore(s => s.khatma);
  const lastPage = useStore(s => s.lastPage);
  const bookmarks = useStore(s => s.bookmarks);
  const [data, setData] = useState<Verse[][] | null>(null);
  const [list, setList] = useState<'prev' | 'next' | null>(null);
  const [size, setSize] = useState(false);
  const [start, setStart] = useState(false);
  useEffect(() => { loadQuran().then(setData).catch(() => {}); }, []);

  const first = data?.[w.from - 1]?.[0];
  const last = data?.[w.to - 1]?.slice(-1)[0];
  const resume = lastPage >= w.from && lastPage <= w.to ? lastPage : w.from;
  const marked = bookmarks.some(b => b.page === resume);
  const share = () => {
    const text = `وردي النهارده من سورة ${first ? surahName(first[0]) + ' آية ' + arNum(first[1]) : ''} (صفحة ${arNum(w.from)}) إلى ${last ? 'سورة ' + surahName(last[0]) + ' آية ' + arNum(last[1]) : ''} (صفحة ${arNum(w.to)})`;
    if (navigator.share) navigator.share({ text }).catch(() => {}); else navigator.clipboard?.writeText(text).then(() => toast('اتنسخ'), () => {});
  };

  return (
    <div>
      <header className="top">
        <button className="icon-btn" onClick={() => { actions.toggleBookmark(resume); toast(marked ? 'اتشالت العلامة' : `اتحطت علامة على صفحة ${arNum(resume)}`); }} aria-label="علامة" aria-pressed={marked} style={marked ? { color: 'var(--accent)' } : undefined}><Icon name="bookmark" /></button>
        <h1>الورد الحالي</h1>
        <button className="icon-btn" onClick={share} aria-label="مشاركة الورد"><Icon name="share" /></button>
      </header>
      <StatsBar items={[
        { icon: 'flame', value: arNum(r.readStreak), label: 'يوم ورا بعض' },
        { icon: 'book', value: arNum(r.totalPages), label: 'صفحة' },
        { icon: 'check', value: arNum(k.finished.length), label: 'ختمة' },
      ]} />

      <section className="card wird">
        <div className="row between small" style={{ color: 'var(--accent)', fontWeight: 600 }}>
          <span>من قوله تعالى</span><span>{juzName(juzOfPage(w.from))}</span>
        </div>
        <p className="wird-ayah">{first ? <>﴿{first[2]}﴾</> : '…'}</p>
        <div className="row between small"><b>سورة {first ? surahName(first[0]) : ''} - آية {first ? arNum(first[1]) : ''}</b><span>صفحة {arNum(w.from)}</span></div>
        <hr />
        <div className="row between small"><b>إلى سورة {last ? surahName(last[0]) : ''} - آية {last ? arNum(last[1]) : ''}</b><span>صفحة {arNum(w.to)}</span></div>
      </section>

      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn primary grow big" onClick={() => openPage(resume)}><Icon name="book" />تابعي قراءة الورد</button>
        <button className="btn gold big" onClick={() => finishWird(w.from, w.to)}>أتممت القراءة<Icon name="next" /></button>
      </div>
      <p className="muted small center" style={{ marginTop: 6 }}>{resume > w.from ? `وقفتي عند صفحة ${arNum(resume)}. ` : ''}الورد {arNum(w.pages)} {w.pages === 1 ? 'صفحة' : w.pages <= 10 ? 'صفحات' : 'صفحة'}.</p>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="card-h"><h2>الختمة الحالية</h2><span className="muted small">{arNum(Math.round(w.progress * 100))}%</span></div>
        <Progress value={w.progress} />
        <div className="row between" style={{ marginTop: 12 }}>
          <button className="linkish" onClick={() => setList('prev')}>الأوراد السابقة: <b>{arNum(w.prev)}</b></button>
          <button className="linkish" onClick={() => setList('next')}>الأوراد القادمة: <b>{arNum(w.left)}</b></button>
        </div>
      </section>

      <div className="stack" style={{ marginTop: 12, gap: 8 }}>
        <button className="btn soft block" onClick={() => setSize(true)}><Icon name="gear" />حجم الورد</button>
        <button className="btn soft block" onClick={() => setStart(true)}><Icon name="pin" />غيّري مكان الورد</button>
        <button className="btn soft block" onClick={() => { actions.addManual(1); toast('اتسجلت صفحة من مصحف ورقي'); }}><Icon name="plus" />قريت صفحة من مصحف ورقي</button>
      </div>

      <Sheet open={size} onClose={() => setSize(false)} title="حجم الورد اليومي"><GoalPicker /></Sheet>
      <Sheet open={start} onClose={() => setStart(false)} title="الورد يبدأ منين؟"><StartPicker onPicked={() => setStart(false)} /></Sheet>
      <WirdList kind={list} onClose={() => setList(null)} data={data} openPage={openPage} />
    </div>
  );
}

export function WirdList({ kind, onClose, data, openPage }: { kind: 'prev' | 'next' | null; onClose: () => void; data: Verse[][] | null; openPage: (p: number) => void }) {
  const w = useWird();
  const k = useStore(s => s.khatma);
  if (!kind) return null;
  const n = w.pages;
  const ranges: [number, number][] = [];
  if (kind === 'prev') for (let p = k.from; p < w.from; p += n) ranges.push([p, Math.min(w.from - 1, p + n - 1)]);
  else for (let p = w.from; p <= TOTAL_PAGES; p += n) ranges.push([p, Math.min(TOTAL_PAGES, p + n - 1)]);
  if (kind === 'prev') ranges.reverse();
  const label = (p: number, end: boolean) => { const v = end ? data?.[p - 1]?.slice(-1)[0] : data?.[p - 1]?.[0]; return v ? `${surahName(v[0])} ${arNum(v[1])}` : `صفحة ${arNum(p)}`; };
  return (
    <Sheet open onClose={onClose} title={kind === 'prev' ? 'الأوراد السابقة' : 'الأوراد القادمة'}>
      {!ranges.length && <p className="empty">لسه مفيش أوراد هنا.</p>}
      <div className="list">
        {ranges.map(([a, b], i) => (
          <button key={a} onClick={() => { onClose(); openPage(a); }}>
            <span className="num">{arNum(kind === 'prev' ? w.prev - i : i + 1)}</span>
            <span className="grow">من {label(a, false)} إلى {label(b, true)}<br /><span className="muted small">صفحة {arNum(a)}{b > a ? ` – ${arNum(b)}` : ''}</span></span>
            {kind === 'next' && i === 0 && <span className="chip on">الحالي</span>}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
