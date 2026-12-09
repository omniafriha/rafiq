import { Fragment, useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/ui';
import { toast, useReading } from '../hooks';
import { actions, useStore } from '../store';
import { arNum, dayKey } from '../lib/date';
import { ayahNumber, JUZ_START, juzOfPage, loadQuran, QURAN_SOURCE, SURAHS, surahOfPage, TOTAL_PAGES, Verse } from '../lib/quran';

export function Quran({ page, setPage }: { page: number; setPage: (p: number) => void }) {
  const [data, setData] = useState<Verse[][] | null>(null);
  const [err, setErr] = useState(false);
  const [index, setIndex] = useState(false);
  const [sel, setSel] = useState<Verse | null>(null);
  const font = useStore(s => s.settings.quranFont);
  const bookmarks = useStore(s => s.bookmarks);
  const reading = useStore(s => s.reading);
  const r = useReading();
  const today = dayKey();
  const touch = useRef<number | null>(null);

  useEffect(() => { loadQuran().then(setData).catch(() => setErr(true)); }, []);
  useEffect(() => { actions.setLastPage(page); window.scrollTo({ top: 0 }); }, [page]);

  const go = (p: number) => setPage(Math.min(TOTAL_PAGES, Math.max(1, p)));
  const readToday = reading.some(e => e.date === today && e.page === page && e.source === 'app');
  const marked = bookmarks.some(b => b.page === page);
  const verses = data?.[page - 1] ?? [];
  const sur = surahOfPage(page);
  const t = r.todayInfo;

  if (err) return <div className="card empty">ماقدرناش نحمّل المصحف. اتأكدي من النت مرة واحدة، وبعد كده هيشتغل من غير نت.<br /><button className="btn primary" style={{ marginTop: 12 }} onClick={() => { setErr(false); loadQuran().then(setData).catch(() => setErr(true)); }}>جرّبي تاني</button></div>;

  return (
    <div onTouchStart={e => (touch.current = e.touches[0].clientX)} onTouchEnd={e => {
      if (touch.current === null) return;
      const dx = e.changedTouches[0].clientX - touch.current; touch.current = null;
      if (dx > 70) go(page + 1); else if (dx < -70) go(page - 1);
    }}>
      <div className="reader-bar">
        <div className="row between">
          <button className="icon-btn" onClick={() => setIndex(true)} aria-label="الفهرس"><Icon name="list" /></button>
          <div className="center">
            <h2 style={{ fontFamily: 'var(--quran)', fontSize: 22 }}>سورة {sur.name}</h2>
            <p className="muted small">الجزء {arNum(juzOfPage(page))} · صفحة {arNum(page)}</p>
          </div>
          <button className="icon-btn" onClick={() => { actions.toggleBookmark(page); toast(marked ? 'اتشالت العلامة' : 'اتحطت علامة على الصفحة'); }} aria-label="علامة" aria-pressed={marked} style={marked ? { color: 'var(--accent)' } : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill={marked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
          </button>
        </div>
        <div className="row between small" style={{ marginTop: 6 }}>
          <span className="muted">النهارده: {arNum(t?.actual ?? 0)} / {arNum(t?.goal ?? 1)} {t?.covered ? '✓' : ''}</span>
          <div className="row" style={{ gap: 6 }}>
            <button className="chip" onClick={() => actions.settings({ quranFont: Math.max(18, font - 2) })} aria-label="تصغير الخط">أ-</button>
            <button className="chip" onClick={() => actions.settings({ quranFont: Math.min(40, font + 2) })} aria-label="تكبير الخط">أ+</button>
          </div>
        </div>
      </div>

      <article className="mushaf" style={{ ['--qsize' as any]: font + 'px' }}>
        {!data && <p className="empty">بيتحمّل المصحف…</p>}
        <div className="qtext">
          {verses.map(v => (
            <Fragment key={v[0] + ':' + v[1]}>
              {v[1] === 1 && (
                <>
                  <div className="surah-head">سورة {SURAHS[v[0] - 1].name}</div>
                  {v[0] !== 1 && v[0] !== 9 && data && <div className="basmala">{data[0][0][2]}</div>}
                </>
              )}
              <span className={'ayah' + (sel && sel[0] === v[0] && sel[1] === v[1] ? ' sel' : '')} onClick={() => setSel(v)}>{v[2]}</span>{' '}
              <span className="ayah-n">{ayahNumber(v[1])}</span>{' '}
            </Fragment>
          ))}
        </div>
        <div className="page-foot"><span>{arNum(page)}</span><span>الجزء {arNum(juzOfPage(page))}</span></div>
      </article>

      <div className="stack" style={{ marginTop: 12 }}>
        {readToday ? (
          <div className="row">
            <button className="btn primary grow" onClick={() => go(page + 1)} disabled={page === TOTAL_PAGES}>الصفحة اللي بعدها</button>
            <button className="btn" onClick={() => { actions.unreadPage(page); toast('اتشال تسجيل الصفحة'); }}>إلغاء التسجيل</button>
          </div>
        ) : (
          <button className="btn primary block" onClick={() => { actions.readPage(page); toast('اتسجلت الصفحة ✓'); if (page < TOTAL_PAGES) go(page + 1); }}>
            <Icon name="check" />قريت الصفحة دي، وعلى اللي بعدها
          </button>
        )}
        <div className="row">
          <button className="btn grow" onClick={() => go(page - 1)} disabled={page === 1}><Icon name="prev" />السابقة</button>
          <button className="btn grow" onClick={() => go(page + 1)} disabled={page === TOTAL_PAGES}>التالية<Icon name="next" /></button>
        </div>
        <p className="muted small center">تقدري تسحبي الصفحة يمين وشمال. اضغطي على أي آية عشان تحفظيها أو تكتبي ملاحظة.</p>
      </div>

      <VerseSheet v={sel} page={page} onClose={() => setSel(null)} />
      <IndexSheet open={index} onClose={() => setIndex(false)} go={p => { go(p); setIndex(false); }} />
    </div>
  );
}

function VerseSheet({ v, page, onClose }: { v: Verse | null; page: number; onClose: () => void }) {
  const saved = useStore(s => s.saved);
  const existing = v ? saved.find(x => x.s === v[0] && x.a === v[1]) : undefined;
  const [note, setNote] = useState('');
  useEffect(() => setNote(existing?.note ?? ''), [v, existing]);
  if (!v) return null;
  const ref = `سورة ${SURAHS[v[0] - 1].name}، آية ${arNum(v[1])}`;
  return (
    <Sheet open onClose={onClose} title={ref}>
      <p className="qtext" style={{ fontSize: 24, textAlign: 'center' }}>{v[2]} <span className="ayah-n">{ayahNumber(v[1])}</span></p>
      <div className="field" style={{ marginTop: 12 }}>
        <label htmlFor="vnote">ملاحظتي (اختياري)</label>
        <textarea id="vnote" value={note} onChange={e => setNote(e.target.value)} placeholder="اكتبي اللي حسّيتيه أو اتعلمتيه من الآية" />
      </div>
      <div className="row wrap" style={{ marginTop: 12 }}>
        <button className="btn primary grow" onClick={() => { actions.saveVerse({ s: v[0], a: v[1], page, note }); toast('اتحفظت الآية'); onClose(); }}><Icon name="heart" />{existing ? 'تحديث' : 'احفظي الآية'}</button>
        {existing && <button className="btn" onClick={() => { actions.unsaveVerse(v[0], v[1]); onClose(); }}>إزالة</button>}
        <button className="btn" onClick={() => { navigator.clipboard?.writeText(`${v[2]} [${ref}]`).then(() => toast('اتنسخت الآية'), () => toast('مقدرتش أنسخ')); }}>نسخ</button>
      </div>
      <div className="note" style={{ marginTop: 14 }}>
        <b>التفسير</b>
        <p className="small">التفسير جوّه التطبيق جاي في المرحلة الثالثة. لحد كده تقدري تقري تفسير الآية من مصدر موثّق:</p>
        <p className="small" style={{ marginTop: 6 }}>
          <a href={`https://quran.com/ar/${v[0]}:${v[1]}/tafsirs/ar-tafsir-muyassar`} target="_blank" rel="noreferrer">التفسير الميسر على Quran.com</a>
          {' · '}
          <a href={`https://quran.com/ar/${v[0]}:${v[1]}/tafsirs/ar-tafsir-ibn-kathir`} target="_blank" rel="noreferrer">تفسير ابن كثير</a>
        </p>
      </div>
    </Sheet>
  );
}

function IndexSheet({ open, onClose, go }: { open: boolean; onClose: () => void; go: (p: number) => void }) {
  const [tab, setTab] = useState<'surah' | 'juz' | 'marks'>('surah');
  const [q, setQ] = useState('');
  const [pg, setPg] = useState('');
  const bookmarks = useStore(s => s.bookmarks);
  const saved = useStore(s => s.saved);
  const norm = (s: string) => s.replace(/[أإآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const list = SURAHS.filter(s => !q || norm(s.name).includes(norm(q)) || String(s.n) === q);
  return (
    <Sheet open={open} onClose={onClose} title="فهرس المصحف">
      <div className="seg" style={{ marginBottom: 10 }}>
        <button className={'chip' + (tab === 'surah' ? ' on' : '')} onClick={() => setTab('surah')}>السور</button>
        <button className={'chip' + (tab === 'juz' ? ' on' : '')} onClick={() => setTab('juz')}>الأجزاء</button>
        <button className={'chip' + (tab === 'marks' ? ' on' : '')} onClick={() => setTab('marks')}>علاماتي وآياتي</button>
      </div>
      <form className="row" style={{ marginBottom: 10 }} onSubmit={e => { e.preventDefault(); const n = +pg; if (n >= 1 && n <= TOTAL_PAGES) go(n); }}>
        <input type="number" inputMode="numeric" min={1} max={604} placeholder="رقم الصفحة (1 - 604)" value={pg} onChange={e => setPg(e.target.value)} />
        <button className="btn primary">روحي</button>
      </form>
      {tab === 'surah' && (
        <>
          <input type="text" placeholder="ابحثي باسم السورة" value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 6 }} />
          <div className="list">
            {list.map(s => (
              <button key={s.n} onClick={() => go(s.page)}>
                <span className="num">{arNum(s.n)}</span>
                <span className="grow"><b style={{ fontFamily: 'var(--quran)', fontSize: 19 }}>{s.name}</b><br /><span className="muted small">{s.type === 'meccan' ? 'مكية' : 'مدنية'} · {arNum(s.ayahs)} آية</span></span>
                <span className="muted small">ص {arNum(s.page)}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {tab === 'juz' && (
        <div className="list">
          {JUZ_START.map((p, i) => (
            <button key={i} onClick={() => go(p)}>
              <span className="num">{arNum(i + 1)}</span>
              <span className="grow">الجزء {arNum(i + 1)}<br /><span className="muted small">يبدأ في سورة {surahOfPage(p).name}</span></span>
              <span className="muted small">ص {arNum(p)}</span>
            </button>
          ))}
        </div>
      )}
      {tab === 'marks' && (
        <div className="list">
          {!bookmarks.length && !saved.length && <p className="empty">لسه مفيش علامات. اضغطي على أيقونة العلامة فوق أي صفحة، أو على آية عشان تحفظيها.</p>}
          {bookmarks.map(b => (
            <button key={'b' + b.page} onClick={() => go(b.page)}>
              <span className="num"><Icon name="bookmark" size={18} /></span>
              <span className="grow">صفحة {arNum(b.page)}<br /><span className="muted small">سورة {surahOfPage(b.page).name}</span></span>
            </button>
          ))}
          {saved.map(v => (
            <button key={'v' + v.s + ':' + v.a} onClick={() => go(v.page)}>
              <span className="num"><Icon name="heart" size={18} /></span>
              <span className="grow">سورة {SURAHS[v.s - 1].name}، آية {arNum(v.a)}{v.note && <><br /><span className="muted small">{v.note}</span></>}</span>
            </button>
          ))}
        </div>
      )}
      <p className="muted small" style={{ marginTop: 14 }}>{QURAN_SOURCE.text} {QURAN_SOURCE.pages}</p>
    </Sheet>
  );
}
