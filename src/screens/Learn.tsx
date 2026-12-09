import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/ui';
import { ShareSheet } from '../components/ShareSheet';
import { ShareContent } from '../lib/shareImage';
import { toast, useToday } from '../hooks';
import { actions, useStore } from '../store';
import { arNum, shortLabel, dayKey } from '../lib/date';
import { ayahNumber, loadQuran, SURAHS, Verse } from '../lib/quran';
import { getTafsir, GHARIB, qulLink, TAFSIRS } from '../lib/tafsir';
import { cardFor, CardRef, findDhikr, KIND_LABEL, NAWAWI, NAWAWI_SOURCE, parseCard } from '../data/learning';
import { PROPHETS, PROPHET_STORIES_NOTE, Prophet } from '../data/prophets';
import { TafsirPanel } from './Quran';

const SOURCES = [
  { name: 'دار الإفتاء المصرية', desc: 'الفتاوى الرسمية في مصر', url: 'https://www.dar-alifta.org' },
  { name: 'الأزهر الشريف', desc: 'البوابة الرسمية للأزهر', url: 'https://www.azhar.eg' },
  { name: 'Quran.com', desc: 'القرآن والتفاسير (Quran Foundation)', url: 'https://quran.com/ar' },
  { name: 'الدرر السنية: الموسوعة الحديثية', desc: 'البحث عن حديث ودرجته', url: 'https://dorar.net/hadith' },
];
const MUYASSAR = TAFSIRS[0];
const prophetTitle = (p: Prophet) => (p.id === 'isa' || p.id === 'zakariya' ? p.name + ' عليهم السلام' : 'سيدنا ' + p.name + ' عليه السلام');
const dateOf = (ts: number) => shortLabel(dayKey(new Date(ts)));

export type LearnTab = 'today' | 'stories' | 'journal' | 'saved';

export function Learn({ tab, setTab, openPage, storyId, setStoryId }: { tab: LearnTab; setTab: (t: LearnTab) => void; openPage: (p: number) => void; storyId: string | null; setStoryId: (id: string | null) => void }) {
  return (
    <div>
      <header className="top"><div><h1>اتعلم كل يوم</h1><p className="muted small">علم نافع بمصدره</p></div></header>
      <div className="seg" style={{ marginBottom: 12 }}>
        {([['today', 'بطاقة النهارده'], ['stories', 'قصص الأنبياء'], ['journal', 'دفتر التدبر'], ['saved', 'محفوظاتي']] as [LearnTab, string][]).map(([k, l]) =>
          <button key={k} className={'chip' + (tab === k ? ' on' : '')} onClick={() => { setTab(k); if (k === 'stories') setStoryId(null); }}>{l}</button>)}
      </div>
      {tab === 'today' && <Today />}
      {tab === 'stories' && <Stories openPage={openPage} storyId={storyId} setStoryId={setStoryId} />}
      {tab === 'journal' && <Journal openPage={openPage} />}
      {tab === 'saved' && <Saved />}
    </div>
  );
}

function useVerses() {
  const [q, setQ] = useState<Verse[][] | null>(null);
  useEffect(() => { loadQuran().then(setQ).catch(() => setQ(null)); }, []);
  return useMemo(() => {
    if (!q) return null;
    const m = new Map<string, { v: Verse; page: number }>();
    q.forEach((pg, i) => pg.forEach(v => m.set(v[0] + ':' + v[1], { v, page: i + 1 })));
    return m;
  }, [q]);
}

function Today() {
  const today = useToday();
  const card = cardFor(today);
  const done = useStore(s => s.learning.done);
  return (
    <>
      <CardView card={card} />
      {!done[card.id]
        ? <button className="btn primary block" style={{ marginTop: 12 }} onClick={() => { actions.learned(card.id); toast('ما شاء الله، اتسجلت ✓'); }}><Icon name="check" />قريتها واتعلمتها</button>
        : <p className="center small" style={{ marginTop: 12, color: 'var(--green)' }}>اتعلمتي بطاقة النهارده ✓</p>}
      <section className="card" style={{ marginTop: 12 }}>
        <div className="card-h"><h2><Icon name="sparkle" />أقسام لسه جاية</h2></div>
        <p className="muted small">الفقه والحلال والحرام والعقيدة والسيرة والتاريخ وأسماء الله الحسنى محتاجين مصدر موثّق ومراجعة قبل ما نعرضهم، فمش هنحط فيهم حاجة لحد ما يجهزوا. لحد كده ارجعي للمصادر الرسمية:</p>
        <div className="list" style={{ marginTop: 6 }}>
          {SOURCES.map(s => (
            <a key={s.url} className="li" href={s.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>
              <span className="grow"><b>{s.name}</b><br /><span className="muted small">{s.desc}</span></span><Icon name="next" size={18} />
            </a>
          ))}
        </div>
      </section>
      <section className="card">
        <div className="card-h"><h2><Icon name="note" />المساعد «دليل»</h2></div>
        <p className="muted small">مساعد بيجاوب على أسئلتك من مصادر موثّقة وبيكتب المرجع مع كل إجابة. ده المرحلة الرابعة، ومش هيشتغل غير بعد ما نختار خدمة ذكاء اصطناعي بموافقتك.</p>
      </section>
    </>
  );
}

function CardView({ card }: { card: CardRef }) {
  const verses = useVerses();
  const saved = useStore(s => s.learning.saved);
  const [extra, setExtra] = useState<{ text: string; s?: number; a?: number } | null>(null);
  const [share, setShare] = useState<ShareContent | null>(null);
  const isSaved = saved.includes(card.id);

  useEffect(() => {
    setExtra(null);
    if (card.kind === 'verse') getTafsir(MUYASSAR, card.s!, card.a!).then(t => setExtra({ text: t })).catch(() => setExtra({ text: '' }));
    if (card.kind === 'word') (async () => {
      const n = SURAHS[card.s! - 1].ayahs;
      for (let k = 0; k < n; k++) {
        const a = ((card.a! - 1 + k) % n) + 1;
        const t = await getTafsir(GHARIB, card.s!, a);
        if (t) return setExtra({ text: t, s: card.s, a });
      }
      setExtra({ text: '' });
    })().catch(() => setExtra({ text: '' }));
  }, [card.id]);

  let body: JSX.Element | null = null;
  let shareC: ShareContent | null = null;
  if (card.kind === 'hadith') {
    const h = NAWAWI.find(x => x.n === card.n)!;
    body = <><p style={{ lineHeight: 2.05, fontSize: 17, whiteSpace: 'pre-line' }}>{h.text}</p><p className="src">{NAWAWI_SOURCE.book}، الحديث رقم {arNum(h.n)}، {NAWAWI_SOURCE.author}. التخريج مكتوب في آخر الحديث. <a href={NAWAWI_SOURCE.link} target="_blank" rel="noreferrer">مصدر النص</a></p></>;
    // A hadith is never cut: long ones are not offered as a story image.
    if (h.text.length <= 700) shareC = { main: h.text, label: `${NAWAWI_SOURCE.book} (${arNum(h.n)})`, source: `${NAWAWI_SOURCE.book}، الإمام النووي، حديث رقم ${arNum(h.n)}` };
  } else if (card.kind === 'dhikr') {
    const d = findDhikr(card.dhikrId!);
    if (d) {
      body = <><p style={{ lineHeight: 2, fontSize: 19, fontFamily: "'Amiri Quran', var(--font)" }}>{d.i.text}</p><p className="small" style={{ marginTop: 8 }}><b>الفضل:</b> {d.i.virtue}</p><p className="src">حصن المسلم، باب «{d.s.chapterTitle}»{d.i.ref ? ` · ${/سورة|آية/.test(d.i.ref) ? d.i.ref : 'رواه ' + d.i.ref}` : ''}</p></>;
      shareC = { main: d.i.text, sub: d.i.virtue ?? undefined, subLabel: 'فضله', label: d.s.title, source: `حصن المسلم، سعيد بن وهف القحطاني${d.i.ref && !/سورة/.test(d.i.ref) ? ' · رواه ' + d.i.ref : ''}` };
    }
  } else {
    const s = extra?.s ?? card.s!, a = extra?.a ?? card.a!;
    const v = verses?.get(s + ':' + a);
    const ref = `سورة ${SURAHS[s - 1].name}، آية ${arNum(a)}`;
    const subLabel = card.kind === 'verse' ? 'التفسير الميسر' : 'معاني الكلمات';
    body = (
      <>
        {v ? <p className="qtext" style={{ fontSize: 25, textAlign: 'center' }}>{v.v[2]} <span className="ayah-n">{ayahNumber(a)}</span></p> : <p className="muted">بيتحمّل…</p>}
        <p className="muted small center">{ref}</p>
        {extra === null ? <p className="muted small">بيتحمّل…</p> : extra.text && (
          <div className="note" style={{ marginTop: 10 }}>
            <b>{subLabel}</b>
            <p style={{ whiteSpace: 'pre-line', lineHeight: 1.9, marginTop: 4 }}>{extra.text}</p>
            <p className="src">{card.kind === 'verse' ? `${MUYASSAR.book}، ${MUYASSAR.author}.` : `${GHARIB.book}.`} <a href={qulLink(card.kind === 'verse' ? MUYASSAR : GHARIB)} target="_blank" rel="noreferrer">المصدر</a></p>
          </div>
        )}
      </>
    );
    if (v) shareC = { main: v.v[2], quran: true, label: ref, sub: extra?.text || undefined, subLabel: extra?.text ? subLabel : undefined, source: `النص: مصحف المدينة، مجمع الملك فهد${extra?.text ? ' · ' + (card.kind === 'verse' ? 'التفسير الميسر' : GHARIB.book) : ''}` };
  }

  return (
    <section className="card">
      <div className="card-h">
        <h2><Icon name="learn" />{KIND_LABEL[card.kind]}</h2>
        <div className="row" style={{ gap: 6 }}>
          {shareC && <button className="icon-btn" aria-label="صورة ستوري" onClick={() => setShare(shareC)}><Icon name="share" /></button>}
          <button className="icon-btn" aria-label={isSaved ? 'شيلي من المحفوظات' : 'احفظي البطاقة'} aria-pressed={isSaved} onClick={() => actions.toggleCard(card.id)} style={isSaved ? { color: 'var(--accent)' } : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
          </button>
        </div>
      </div>
      {body}
      <ShareSheet content={share} onClose={() => setShare(null)} />
    </section>
  );
}

function Saved() {
  const learning = useStore(s => s.learning);
  const [open, setOpen] = useState<string | null>(null);
  const ids = [...new Set([...learning.saved, ...Object.keys(learning.done)])];
  if (!ids.length) return <div className="card empty">البطاقات اللي هتتعلميها أو تحفظيها هتظهر هنا عشان تراجعيها.</div>;
  return (
    <>
      <div className="list card">
        {ids.map(id => {
          const c = parseCard(id);
          const title = c.kind === 'hadith' ? `الأربعون النووية (${arNum(c.n!)})` : c.kind === 'dhikr' ? (findDhikr(c.dhikrId!)?.s.title ?? 'ذكر') : `سورة ${SURAHS[c.s! - 1].name}، آية ${arNum(c.a!)}`;
          return (
            <button key={id} onClick={() => setOpen(id)}>
              <span className="num">{learning.saved.includes(id) ? <Icon name="bookmark" size={18} /> : '✓'}</span>
              <span className="grow">{title}<br /><span className="muted small">{KIND_LABEL[c.kind]}{learning.done[id] ? ` · اتعلمتيها ${dateOf(learning.done[id])}` : ''}</span></span>
            </button>
          );
        })}
      </div>
      <Sheet open={!!open} onClose={() => setOpen(null)} title="مراجعة">{open && <CardView card={parseCard(open)} />}</Sheet>
    </>
  );
}

function Stories({ openPage, storyId, setStoryId }: { openPage: (p: number) => void; storyId: string | null; setStoryId: (id: string | null) => void }) {
  const sel = PROPHETS.find(p => p.id === storyId);
  if (sel) return <Story p={sel} back={() => setStoryId(null)} openPage={openPage} />;
  return (
    <>
      <p className="note small" style={{ marginBottom: 12 }}>{PROPHET_STORIES_NOTE}</p>
      <div className="list card">
        {PROPHETS.map(p => (
          <button key={p.id} onClick={() => setStoryId(p.id)}>
            <span className="num">{arNum(p.passages.length)}</span>
            <span className="grow"><b>{prophetTitle(p)}</b><br /><span className="muted small">{p.passages.map(x => x.title).slice(0, 2).join(' · ')}{p.passages.length > 2 ? ' …' : ''}</span></span>
            <Icon name="next" size={18} />
          </button>
        ))}
      </div>
    </>
  );
}

function Story({ p, back, openPage }: { p: Prophet; back: () => void; openPage: (pg: number) => void }) {
  const verses = useVerses();
  const [simple, setSimple] = useState(true);
  const [i, setI] = useState(0);
  const [tf, setTf] = useState<Record<number, string>>({});
  const [share, setShare] = useState<ShareContent | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const ps = p.passages[i];
  const ref = (a: number) => `سورة ${SURAHS[ps.s - 1].name}، آية ${arNum(a)}`;
  useEffect(() => { setI(0); }, [p.id]);
  useEffect(() => {
    setTf({}); window.scrollTo({ top: 0 });
    Promise.all(Array.from({ length: ps.to - ps.from + 1 }, (_, k) => getTafsir(MUYASSAR, ps.s, ps.from + k).then(t => [ps.from + k, t] as const)))
      .then(r => setTf(Object.fromEntries(r))).catch(() => setTf({}));
  }, [i, p.id]);
  const range = Array.from({ length: ps.to - ps.from + 1 }, (_, k) => ps.from + k);
  return (
    <div>
      <button className="btn soft" onClick={back} style={{ marginBottom: 10 }}><Icon name="prev" />كل القصص</button>
      <h2 style={{ fontSize: 24 }}>{prophetTitle(p)}</h2>
      <p className="muted small" style={{ margin: '4px 0 10px' }}>الجزء {arNum(i + 1)} من {arNum(p.passages.length)}: {ps.title} · سورة {SURAHS[ps.s - 1].name} ({arNum(ps.from)}{ps.to !== ps.from ? ' - ' + arNum(ps.to) : ''})</p>
      <div className="seg" style={{ marginBottom: 10 }}>
        <button className={'chip' + (simple ? ' on' : '')} onClick={() => setSimple(true)}>مبسّطة (مع التفسير الميسر)</button>
        <button className={'chip' + (!simple ? ' on' : '')} onClick={() => setSimple(false)}>الآيات متصلة</button>
      </div>
      <article className="mushaf">
        {!verses ? <p className="muted">بيتحمّل…</p> : simple ? range.map(a => (
          <div key={a} style={{ marginBottom: 16 }}>
            <p className="qtext ayah" style={{ textAlignLast: 'auto' }} onClick={() => setSel(a)}>{verses.get(ps.s + ':' + a)!.v[2]} <span className="ayah-n">{ayahNumber(a)}</span></p>
            {tf[a] && <p className="small muted" style={{ lineHeight: 1.9, borderInlineStart: '3px solid var(--line)', paddingInlineStart: 10 }}>{tf[a]}</p>}
          </div>
        )) : (
          <div className="qtext">{range.map(a => <span key={a}><span className="ayah" onClick={() => setSel(a)}>{verses.get(ps.s + ':' + a)!.v[2]}</span> <span className="ayah-n">{ayahNumber(a)}</span> </span>)}</div>
        )}
      </article>
      {simple && <p className="src" style={{ marginTop: 8 }}>الشرح: {MUYASSAR.book}، {MUYASSAR.author}.</p>}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn grow" disabled={i === 0} onClick={() => setI(i - 1)}><Icon name="prev" />اللي قبله</button>
        <button className="btn primary grow" disabled={i === p.passages.length - 1} onClick={() => setI(i + 1)}>اللي بعده<Icon name="next" /></button>
      </div>
      {verses && <button className="btn soft block" style={{ marginTop: 10 }} onClick={() => openPage(verses.get(ps.s + ':' + ps.from)!.page)}><Icon name="book" />افتحيها في المصحف</button>}
      <p className="muted small" style={{ marginTop: 10 }}>اضغطي على أي آية عشان تشوفي التفاسير التانية أو تعملي منها صورة ستوري.</p>
      <Sheet open={sel !== null && !share} onClose={() => setSel(null)} title={sel ? ref(sel) : ''}>
        {sel !== null && verses && (
          <>
            <p className="qtext" style={{ fontSize: 25, textAlign: 'center' }}>{verses.get(ps.s + ':' + sel)!.v[2]} <span className="ayah-n">{ayahNumber(sel)}</span></p>
            <button className="btn primary block" style={{ marginTop: 10 }} onClick={() => setShare({ main: verses.get(ps.s + ':' + sel)!.v[2], quran: true, label: `قصة ${p.name} · ${ref(sel)}`, sub: tf[sel] || undefined, subLabel: tf[sel] ? 'التفسير الميسر' : undefined, source: `النص: مصحف المدينة، مجمع الملك فهد${tf[sel] ? ' · التفسير الميسر' : ''}` })}><Icon name="share" />صورة ستوري</button>
            <TafsirPanel s={ps.s} a={sel} />
          </>
        )}
      </Sheet>
      <ShareSheet content={share} onClose={() => setShare(null)} />
    </div>
  );
}

function Journal({ openPage }: { openPage: (p: number) => void }) {
  const saved = useStore(s => s.saved);
  const refl = useStore(s => s.reflections);
  const [text, setText] = useState('');
  const [share, setShare] = useState<ShareContent | null>(null);
  const items = [
    ...saved.map(v => ({ ts: v.ts, kind: 'verse' as const, v })),
    ...refl.map(r => ({ ts: r.ts, kind: 'free' as const, r })),
  ].sort((a, b) => b.ts - a.ts);
  return (
    <>
      <section className="card">
        <h3>خاطرة جديدة</h3>
        <textarea style={{ marginTop: 8 }} value={text} onChange={e => setText(e.target.value)} placeholder="اكتبي اللي في قلبك، أو حاجة اتعلمتيها النهارده" aria-label="خاطرة جديدة" />
        <button className="btn primary block" style={{ marginTop: 10 }} onClick={() => { actions.addReflection(text); setText(''); toast('اتحفظت ✓'); }} disabled={!text.trim()}>احفظي</button>
      </section>
      {!items.length && <div className="card empty">دفترك لسه فاضي. من المصحف اضغطي على أي آية واكتبي خاطرتك، أو اكتبي هنا.</div>}
      {items.map(it => it.kind === 'verse' ? (
        <section className="card" key={'v' + it.v.s + ':' + it.v.a}>
          <div className="row between"><b>سورة {SURAHS[it.v.s - 1].name}، آية {arNum(it.v.a)}</b><span className="muted small">{dateOf(it.ts)}</span></div>
          {it.v.note ? <p style={{ marginTop: 6, whiteSpace: 'pre-line' }}>{it.v.note}</p> : <p className="muted small" style={{ marginTop: 6 }}>آية محفوظة من غير خاطرة.</p>}
          <div className="row wrap" style={{ marginTop: 10 }}>
            <button className="chip" onClick={() => openPage(it.v.page)}>افتحيها في المصحف</button>
            {it.v.note && <button className="chip" onClick={() => setShare({ main: it.v.note, label: 'خاطرة من دفتر التدبر', source: `تأمل شخصي في سورة ${SURAHS[it.v.s - 1].name}، آية ${arNum(it.v.a)} (مش تفسير)` })}>صورة ستوري</button>}
          </div>
        </section>
      ) : (
        <section className="card" key={it.r.id}>
          <div className="row between"><b>خاطرة</b><span className="muted small">{dateOf(it.ts)}</span></div>
          <p style={{ marginTop: 6, whiteSpace: 'pre-line' }}>{it.r.text}</p>
          <div className="row wrap" style={{ marginTop: 10 }}>
            <button className="chip" onClick={() => setShare({ main: it.r.text, label: 'خاطرة من دفتر التدبر', source: 'تأمل شخصي (مش تفسير)' })}>صورة ستوري</button>
            <button className="chip" onClick={() => actions.removeReflection(it.r.id)}>امسحي</button>
          </div>
        </section>
      ))}
      <ShareSheet content={share} onClose={() => setShare(null)} />
    </>
  );
}
