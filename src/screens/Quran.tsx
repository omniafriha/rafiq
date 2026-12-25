import { Fragment, Ref, useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/ui';
import { toast, useReading } from '../hooks';
import { actions, useStore } from '../store';
import { arNum, dayKey } from '../lib/date';
import { ShareSheet } from '../components/ShareSheet';
import { ShareContent } from '../lib/shareImage';
import { getSimple, getSurahIntro, getTafsir, SimpleExplain, GHARIB, qulLink, quranComLink, REFLECTION_PROMPTS, TafsirKey, TAFSIRS, TAFSIR_NOTE } from '../lib/tafsir';
import { PROPHETS } from '../data/prophets';
import { finishWird, useWird } from './Wird';
import { TajweedLegend, TajweedText, useTajweed } from '../components/Tajweed';
import { ayahNumber, JUZ_START, juzOfPage, loadQuran, QURAN_SOURCE, SURAHS, surahOfPage, TOTAL_PAGES, Verse } from '../lib/quran';

export function Quran({ page, setPage, openStory, openHifz, backToWird }: { page: number; setPage: (p: number) => void; openStory?: (id: string) => void; openHifz?: () => void; backToWird?: () => void }) {
  const w = useWird();
  const [data, setData] = useState<Verse[][] | null>(null);
  const [err, setErr] = useState(false);
  const [index, setIndex] = useState(false);
  const [sel, setSel] = useState<Verse | null>(null);
  const font = useStore(s => s.settings.quranFont);
  const bookmarks = useStore(s => s.bookmarks);
  const reading = useStore(s => s.reading);
  const r = useReading();
  const today = dayKey();
  const tj = useTajweed();
  const tjOn = useStore(s => s.settings.tajweed);
  const [legend, setLegend] = useState(false);

  useEffect(() => { loadQuran().then(setData).catch(() => setErr(true)); }, []);
  useEffect(() => { actions.setLastPage(page); window.scrollTo({ top: 0 }); }, [page]);

  const go = (p: number) => setPage(Math.min(TOTAL_PAGES, Math.max(1, p)));
  const readToday = reading.some(e => e.date === today && e.page === page && e.source === 'app');
  const marked = bookmarks.some(b => b.page === page);
  const verses = data?.[page - 1] ?? [];
  const sur = surahOfPage(page);
  const t = r.todayInfo;
  const pageSurahs = [...new Set(verses.map(v => v[0]))];
  const suggest = PROPHETS.find(p => p.surahs.some(n => pageSurahs.includes(n)) || p.passages.some(ps => verses.some(v => v[0] === ps.s && v[1] >= ps.from && v[1] <= ps.to)));

  if (err) return <div className="card empty">ماقدرناش نحمّل المصحف. اتأكدي من النت مرة واحدة، وبعد كده هيشتغل من غير نت.<br /><button className="btn primary" style={{ marginTop: 12 }} onClick={() => { setErr(false); loadQuran().then(setData).catch(() => setErr(true)); }}>جرّبي تاني</button></div>;

  return (
    // No swipe-to-turn: on a phone a slightly diagonal scroll was read as a swipe and turned the page mid-reading.
    <div>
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
            {openHifz && <button className="chip gold-chip" onClick={openHifz}>الحفظ</button>}
            <button className={'chip' + (tjOn ? ' on' : '')} aria-pressed={tjOn} onClick={() => actions.settings({ tajweed: !tjOn })}>تجويد</button>
            <button className="chip" onClick={() => actions.settings({ quranFont: Math.max(18, font - 2) })} aria-label="تصغير الخط">أ-</button>
            <button className="chip" onClick={() => actions.settings({ quranFont: Math.min(40, font + 2) })} aria-label="تكبير الخط">أ+</button>
          </div>
        </div>
      </div>

      {page >= w.from && page <= w.to ? (
        <div className="wird-bar">
          <span className="small"><b>ورد اليوم</b>: صفحة {arNum(page - w.from + 1)} من {arNum(w.pages)}</span>
          {page === w.to
            ? <button className="btn gold" onClick={() => { finishWird(w.from, w.to); backToWird?.(); }}>أتممت الورد ✓</button>
            : <button className="chip" onClick={backToWird}>الورد</button>}
        </div>
      ) : backToWird && (
        <div className="wird-bar">
          <span className="small muted">إنتي برا ورد اليوم (صفحة {arNum(w.from)}{w.to > w.from ? `–${arNum(w.to)}` : ''})</span>
          <button className="chip" onClick={() => go(w.from)}>روحي للورد</button>
        </div>
      )}
      {suggest && <button className="note row" style={{ width: '100%', border: 0, marginBottom: 10, textAlign: 'start' }} onClick={() => openStory?.(suggest.id)}><Icon name="book" /><span className="grow">تحبي تقرئي قصة {suggest.id === 'isa' || suggest.id === 'zakariya' ? suggest.name : 'سيدنا ' + suggest.name} {suggest.id === 'isa' || suggest.id === 'zakariya' ? 'عليهم السلام' : 'عليه السلام'}؟</span><Icon name="next" /></button>}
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
              <span className={'ayah' + (sel && sel[0] === v[0] && sel[1] === v[1] ? ' sel' : '')} onClick={() => setSel(v)}>{tj ? <TajweedText src={tj[v[0] - 1][v[1] - 1]} /> : v[2]}</span>{' '}
              <span className="ayah-n">{ayahNumber(v[1])}</span>{' '}
            </Fragment>
          ))}
        </div>
        {tj && <button className="tj-hint" onClick={() => setLegend(true)}>معنى ألوان التجويد</button>}
        <div className="page-foot"><span>{arNum(page)}</span><span>الجزء {arNum(juzOfPage(page))}</span></div>
      </article>

      <div className="stack" style={{ marginTop: 12 }}>
        {readToday ? (
          <div className="row">
            <button className="btn primary grow" onClick={() => go(page + 1)} disabled={page === TOTAL_PAGES}>الصفحة اللي بعدها</button>
            <button className="btn" onClick={() => { actions.unreadPage(page); toast('اتشال تسجيل الصفحة'); }}>إلغاء التسجيل</button>
          </div>
        ) : (
          <button className="btn primary block" onClick={() => { actions.readPage(page); toast('اتسجلت الصفحة ✓'); }}>
            <Icon name="check" />أتممت قراءة الصفحة
          </button>
        )}
        <div className="row">
          <button className="btn grow" onClick={() => go(page - 1)} disabled={page === 1}><Icon name="prev" />السابقة</button>
          <button className="btn grow" onClick={() => go(page + 1)} disabled={page === TOTAL_PAGES}>التالية<Icon name="next" /></button>
        </div>
        <p className="muted small center">الصفحة مش هتتقلب لوحدها. اضغطي على أي آية عشان تحفظيها أو تكتبي ملاحظة.</p>
      </div>

      <Sheet open={legend} onClose={() => setLegend(false)} title="ألوان التجويد"><TajweedLegend /></Sheet>
      <VerseSheet v={sel} page={page} onClose={() => setSel(null)} />
      <IndexSheet open={index} onClose={() => setIndex(false)} go={p => { go(p); setIndex(false); }} />
    </div>
  );
}

function VerseSheet({ v, page, onClose }: { v: Verse | null; page: number; onClose: () => void }) {
  const saved = useStore(s => s.saved);
  const existing = v ? saved.find(x => x.s === v[0] && x.a === v[1]) : undefined;
  const [note, setNote] = useState('');
  const [share, setShare] = useState<ShareContent | null>(null);
  const [tafsirText, setTafsirText] = useState('');
  useEffect(() => setNote(existing?.note ?? ''), [v, existing]);
  if (!v) return null;
  const ref = `سورة ${SURAHS[v[0] - 1].name}، آية ${arNum(v[1])}`;
  return (
    <>
      <Sheet open={!share} onClose={onClose} title={ref}>
        <p className="qtext" style={{ fontSize: 26, textAlign: 'center' }}>{v[2]} <span className="ayah-n">{ayahNumber(v[1])}</span></p>
        <div className="row wrap" style={{ marginTop: 12 }}>
          <button className="btn primary grow" onClick={() => setShare({ main: v[2], quran: true, label: ref, sub: tafsirText, subLabel: tafsirText ? 'التفسير الميسر' : undefined, source: tafsirText ? 'النص: مصحف المدينة (مجمع الملك فهد) · التفسير الميسر، مجمع الملك فهد' : 'النص: مصحف المدينة، مجمع الملك فهد لطباعة المصحف الشريف' })}><Icon name="next" />صورة ستوري</button>
          <button className="btn grow" onClick={() => { navigator.clipboard?.writeText(`${v[2]} [${ref}]`).then(() => toast('اتنسخت الآية'), () => toast('مقدرتش أنسخ')); }}>نسخ</button>
        </div>
        <TafsirPanel s={v[0]} a={v[1]} onMuyassar={setTafsirText} />
        <section className="card" style={{ marginTop: 12 }}>
          <h3>تدبري (دفتر التدبر)</h3>
          <p className="muted small" style={{ margin: '4px 0 8px' }}>أسئلة من رفيق تساعدك تفكري، مش تفسير:</p>
          <ul className="small" style={{ margin: '0 0 8px', paddingInlineStart: 18 }}>
            {REFLECTION_PROMPTS.slice((v[1] % 3), (v[1] % 3) + 2).map(q => <li key={q}>{q}</li>)}
          </ul>
          <textarea aria-label="خاطرتي" value={note} onChange={e => setNote(e.target.value)} placeholder="اكتبي خاطرتك أو اللي اتعلمتيه من الآية" />
          <div className="row wrap" style={{ marginTop: 10 }}>
            <button className="btn primary grow" onClick={() => { actions.saveVerse({ s: v[0], a: v[1], page, note }); toast('اتحفظت في دفتر التدبر'); onClose(); }}><Icon name="heart" />{existing ? 'تحديث' : 'احفظيها'}</button>
            {existing && <button className="btn" onClick={() => { actions.unsaveVerse(v[0], v[1]); onClose(); }}>إزالة</button>}
          </div>
        </section>
      </Sheet>
      <ShareSheet content={share} onClose={() => setShare(null)} />
    </>
  );
}

export function TafsirPanel({ s, a, onMuyassar }: { s: number; a: number; onMuyassar?: (t: string) => void }) {
  const [key, setKey] = useState<TafsirKey>('muyassar');
  const [text, setText] = useState<string | null>(null);
  const [words, setWords] = useState('');
  const [intro, setIntro] = useState('');
  const [err, setErr] = useState(false);
  const [simple, setSimple] = useState<SimpleExplain | null>(null);
  const simpleRef = useRef<HTMLElement>(null);
  const t = TAFSIRS.find(x => x.key === key)!;
  useEffect(() => {
    let alive = true; setSimple(null);
    getSimple(s, a).then(x => { if (alive) setSimple(x); }).catch(() => {});
    return () => { alive = false; };
  }, [s, a]);
  useEffect(() => {
    let alive = true; setText(null); setErr(false);
    getTafsir(t, s, a).then(x => { if (alive) { setText(x); if (key === 'muyassar') onMuyassar?.(x); } }).catch(() => alive && setErr(true));
    return () => { alive = false; };
  }, [key, s, a]);
  useEffect(() => {
    getTafsir(GHARIB, s, a).then(w => setWords(w.replace(/\n{2,}/g, '\n'))).catch(() => setWords(''));
    if (a === 1) getSurahIntro(s).then(setIntro).catch(() => setIntro('')); else setIntro('');
  }, [s, a]);
  return (
    <>
    {simple && (
      <button className="btn soft block" style={{ marginTop: 10 }} onClick={() => simpleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
        <Icon name="sparkle" />الشرح البسيط: {simple.title}
      </button>
    )}
    <section className="card" style={{ marginTop: 12 }}>
      <h3 style={{ marginBottom: 8 }}>التفسير</h3>
      <div className="seg" style={{ marginBottom: 10 }}>
        {TAFSIRS.map(x => <button key={x.key} className={'chip' + (key === x.key ? ' on' : '')} onClick={() => setKey(x.key)}>{x.title}</button>)}
      </div>
      {err ? <p className="muted small">{t.local ? 'ماقدرناش نفتح التفسير.' : 'التفسير ده بيتحمّل من النت. اتأكدي إنك متصلة وجرّبي تاني.'}</p>
        : text === null ? <p className="muted small">بيتحمّل…</p>
        : <p style={{ whiteSpace: 'pre-line', lineHeight: 1.95, maxHeight: key === 'ibnkathir' ? 420 : undefined, overflowY: key === 'ibnkathir' ? 'auto' : undefined }}>{text || 'مفيش نص للآية دي في المصدر.'}</p>}
      <p className="src" style={{ marginTop: 8 }}>
        {t.book}، {t.author}. <a href={qulLink(t)} target="_blank" rel="noreferrer">المصدر (QUL)</a> · <a href={quranComLink(s, a)} target="_blank" rel="noreferrer">Quran.com</a><br />{TAFSIR_NOTE}
      </p>
      {words && (
        <details style={{ marginTop: 10 }} open>
          <summary className="lbl">معاني الكلمات</summary>
          <p className="small" style={{ whiteSpace: 'pre-line', lineHeight: 1.9, marginTop: 6 }}>{words}</p>
          <p className="src">{GHARIB.book}. <a href={qulLink(GHARIB)} target="_blank" rel="noreferrer">المصدر (QUL)</a></p>
        </details>
      )}
      {intro && (
        <details style={{ marginTop: 10 }}>
          <summary className="lbl">تعريف بالسورة ومقاصدها</summary>
          <p className="small" style={{ whiteSpace: 'pre-line', lineHeight: 1.9, marginTop: 6 }}>{intro}</p>
          <p className="src">مرفق مع نسخة التفسير الميسر في مكتبة QUL.</p>
        </details>
      )}
    </section>
    {simple && <SimplePanel x={simple} ref_={simpleRef} />}
    </>
  );
}

/** Text with ﴿quoted words﴾ drawn in the mushaf font. */
function WithQuotes({ text }: { text: string }) {
  return <>{text.split(/(﴿[^﴾]*﴾)/).map((p, i) => p.startsWith('﴿') ? <span key={i} className="q-inline">{p}</span> : p)}</>;
}

function SimplePanel({ x, ref_ }: { x: SimpleExplain; ref_: Ref<HTMLElement> }) {
  const books = x.from.map(k => TAFSIRS.find(t => t.key === k)!.title).join('، ');
  return (
    <section className="card simple" ref={ref_}>
      <p className="simple-tag"><Icon name="sparkle" />الشرح البسيط</p>
      <h3><WithQuotes text={x.title} /></h3>
      {x.about && <p className="simple-about small">{x.about}</p>}
      <h4>الآية بتقول إيه؟</h4>
      <p><WithQuotes text={x.meaning} /></p>
      <h4>طب ده في يومي إزاي؟</h4>
      <p><WithQuotes text={x.life} /></p>
      <div className="simple-step"><b>خطوة النهارده</b><p><WithQuotes text={x.step} /></p></div>
      <p className="src">ده تبسيط وخواطر من رفيق للتطبيق في حياتك، مش تفسير ولا فتوى. معنى الآية هنا معتمد على: {books}. النصوص الكاملة في كارت التفسير فوق.</p>
    </section>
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
