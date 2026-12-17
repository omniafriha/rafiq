import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Progress, Sheet, StatsBar } from '../components/ui';
import { actions, useStore } from '../store';
import { arNum, dayKey, hijriShort } from '../lib/date';
import { ADHKAR, ADHKAR_SOURCE, Dhikr, DhikrSection, MAIN_SECTIONS, section, SITUATION_SECTIONS } from '../data/adhkar';
import { adhkarDone, adhkarHistory, streakOf } from '../lib/stats';
import { toast } from '../hooks';

/* Line drawings for the tiles. Each is a set of SVG paths on a 64x64 grid. */
const ART: Record<string, string> = {
  morning: 'M32 20a12 12 0 1 0 0 24 12 12 0 0 0 0-24zM32 26a6 6 0 0 1 6 6M32 6v7M32 51v7M6 32h7M51 32h7M13.6 13.6l5 5M45.4 45.4l5 5M13.6 50.4l5-5M45.4 18.6l5-5',
  evening: 'M40 14a16 16 0 1 0 10 28A13 13 0 0 1 40 14zM8 50h48M14 56h36M10 44h8',
  sleep: 'M36 10a20 20 0 1 0 18 30A16 16 0 0 1 36 10zM46 12l2 4 4 2-4 2-2 4-2-4-4-2 4-2zM52 28l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  afterPrayer: 'M32 8a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM24 58V30c0-4 4-8 8-8s8 4 8 8v28M24 36l-6 10M40 36l6 10M28 22l8 0',
  waking: 'M12 44a20 20 0 0 1 40 0M6 44h52M10 50h44M16 56h32M32 10v8M16 18l5 5M48 18l-5 5',
  general: 'M32 6l6 8 10-2-2 10 8 6-8 6 2 10-10-2-6 8-6-8-10 2 2-10-8-6 8-6-2-10 10 2z',
  istighfar: 'M20 54V30c0-3 2-5 4-5s4 2 4 5v8M28 38V22c0-3 2-5 4-5s4 2 4 5v16M36 38V26c0-3 2-5 4-5s4 2 4 5v28M20 54h24',
  situations: 'M8 40l20-6 14-16c2-2 6-2 7 0 1 2 0 4-2 6L34 38l-4 16-4 2-2-12-12 4-4-2zM18 24l10 4',
  favorites: 'M32 54S12 41 12 26a10 10 0 0 1 20-4 10 10 0 0 1 20 4c0 15-20 28-20 28z',
  tasbeeh: 'M32 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM20 14a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM44 14a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM14 26a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM50 26a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM32 40v16M26 56h12',
};

const TILES: { key: string; title: string; colors: [string, string]; wide?: boolean }[] = [
  { key: 'morning', title: 'أذكار الصباح', colors: ['#3f8fe0', '#2a5fb0'], wide: true },
  { key: 'evening', title: 'أذكار المساء', colors: ['#5a2d8c', '#241040'], wide: true },
  { key: 'sleep', title: 'أذكار النوم', colors: ['#a03c98', '#5a1850'] },
  { key: 'afterPrayer', title: 'بعد الصلاة', colors: ['#4caa55', '#2a6e32'] },
  { key: 'waking', title: 'الاستيقاظ', colors: ['#47a3c9', '#24607e'] },
  { key: 'general', title: 'تسبيح وتهليل', colors: ['#e07a33', '#9b4318'] },
  { key: 'istighfar', title: 'الاستغفار', colors: ['#8cbd3c', '#4c7a1e'] },
  { key: 'situations', title: 'أدعية المواقف', colors: ['#d8a92a', '#9a6f12'] },
  { key: 'favorites', title: 'المفضلة', colors: ['#c75b9b', '#8b2f68'] },
  { key: 'tasbeeh', title: 'السبحة', colors: ['#4cc0b5', '#22807a'] },
];

interface Entry { d: Dhikr; s: DhikrSection }

function entriesFor(key: string, favs: string[]): Entry[] {
  if (key === 'situations') return SITUATION_SECTIONS.flatMap(k => section(k).items.map(d => ({ d, s: section(k) })));
  if (key === 'favorites') return ADHKAR.flatMap(s => s.items.filter(i => favs.includes(i.id)).map(d => ({ d, s })));
  const s = section(key);
  return s ? s.items.map(d => ({ d, s })) : [];
}

const titleOf = (key: string) => TILES.find(t => t.key === key)?.title ?? section(key)?.title ?? '';

export function Adhkar({ sectionKey, setSection }: { sectionKey: string; setSection: (k: string) => void }) {
  const [about, setAbout] = useState(false);
  const favs = useStore(s => s.favorites);
  const all = useStore(s => s.adhkar);
  const hOff = useStore(s => s.settings.hijriOffset);
  const today = dayKey();
  const rec = all[today];
  const hist = adhkarHistory(all, MAIN_SECTIONS.map(section));

  if (sectionKey === 'tasbeeh') return <Tasbeeh back={() => setSection('')} />;
  if (sectionKey) return <Reader key={sectionKey} title={titleOf(sectionKey)} list={entriesFor(sectionKey, favs)} back={() => setSection('')} />;

  return (
    <div>
      <header className="top">
        <div><h1>الأذكار</h1><p className="muted small">من كتاب حصن المسلم</p></div>
        <button className="icon-btn" onClick={() => setAbout(true)} aria-label="عن المصدر"><Icon name="note" /></button>
      </header>
      <StatsBar items={[
        { icon: 'flame', value: arNum(streakOf(hist.days, today)), label: 'يوم ورا بعض' },
        { icon: 'check', value: arNum(hist.completions), label: 'إتمام' },
        { icon: 'calendar', value: hijriShort(today, hOff) },
      ]} />
      <div className="tiles">
        {TILES.map(t => {
          const items = t.key === 'tasbeeh' ? [] : entriesFor(t.key, favs).map(e => e.d);
          const done = adhkarDone(rec, items);
          return (
            <button key={t.key} className={'tile' + (t.wide ? ' wide' : '')} style={{ background: `linear-gradient(160deg, ${t.colors[0]}, ${t.colors[1]})` }} onClick={() => setSection(t.key)}>
              <svg className="art" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ART[t.key]} /></svg>
              <span className="t">{t.title}</span>
              {items.length > 0 && <span className="c">{done === items.length ? 'تمّت ✓' : `${arNum(done)} / ${arNum(items.length)}`}</span>}
            </button>
          );
        })}
      </div>
      <Sheet open={about} onClose={() => setAbout(false)} title="مصدر الأذكار">
        <div className="stack">
          <p><b>{ADHKAR_SOURCE.book}</b><br /><span className="muted">{ADHKAR_SOURCE.author}</span></p>
          <p className="small">{ADHKAR_SOURCE.data} <a href={ADHKAR_SOURCE.link} target="_blank" rel="noreferrer">المصدر</a></p>
          <p className="small">لما يكون اسم كتاب الحديث معروف (زي البخاري أو مسلم) بنكتبه تحت الذكر. {ADHKAR_SOURCE.grading}</p>
        </div>
      </Sheet>
    </div>
  );
}

const timesLabel = (n: number) => n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتين' : n <= 10 ? `${arNum(n)} مرات` : `${arNum(n)} مرة`;
const vibrate = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not supported */ } };

/** One dhikr per page. Tapping anywhere on the page counts down from the number of times it is said; at zero it turns to the next page. */
function Reader({ title, list, back }: { title: string; list: Entry[]; back: () => void }) {
  const today = dayKey();
  const rec = useStore(s => s.adhkar[today]) ?? {};
  const favs = useStore(s => s.favorites);
  const firstOpen = Math.max(0, list.findIndex(e => (rec[e.d.id] ?? 0) < e.d.count));
  const [i, setI] = useState(firstOpen);
  const [light, setLight] = useState(false);
  const [finished, setFinished] = useState(list.length > 0 && list.every(e => (rec[e.d.id] ?? 0) >= e.d.count));
  const touch = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);

  const done = adhkarDone(rec, list.map(e => e.d));
  if (!list.length) {
    return (
      <div className="reader">
        <ReaderTop title={title} back={back} light={light} setLight={setLight} />
        <div className="reader-body"><p className="empty">مجموعتك الخاصة فاضية. اضغطي على القلب في صفحة أي ذكر عشان يتضاف هنا.</p></div>
      </div>
    );
  }

  const { d, s } = list[Math.min(i, list.length - 1)];
  const target = d.options ? (rec[d.id + '@t'] ?? d.options[0]) : d.count;
  const value = rec[d.id] ?? 0;
  const complete = value >= target;
  const fav = favs.includes(d.id);

  const go = (n: number) => { window.clearTimeout(timer.current); setFinished(false); setI(Math.min(list.length - 1, Math.max(0, n))); };
  const next = () => (i < list.length - 1 ? go(i + 1) : setFinished(true));
  const count = () => {
    if (complete) { next(); return; }
    actions.dhikr(d.id, 1, target);
    if (value + 1 >= target) {
      vibrate([30, 40, 30]);
      timer.current = window.setTimeout(next, 450);
    } else vibrate(12);
  };
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const share = () => {
    const text = `${d.text}\n\n(${title})`;
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else navigator.clipboard?.writeText(text).then(() => toast('اتنسخ الذكر'), () => {});
  };

  if (finished) {
    return (
      <div className={'reader' + (light ? ' light' : '')}>
        <ReaderTop title={title} back={back} light={light} setLight={setLight} />
        <div className="reader-body center" style={{ display: 'grid', alignContent: 'center', gap: 14 }}>
          <div style={{ fontSize: 54 }}>🤍</div>
          <h2>تمّت {title}</h2>
          <p className="muted">ربنا يتقبل منك ويحفظك.</p>
          <button className="btn primary" onClick={back}>رجوع للأذكار</button>
          <button className="btn" onClick={() => go(0)}>اقرئيها تاني من الأول</button>
        </div>
      </div>
    );
  }

  return (
    <div className={'reader' + (light ? ' light' : '')}>
      <ReaderTop title={title} back={back} light={light} setLight={setLight} />
      <div className="reader-prog"><span>{arNum(done)}/{arNum(list.length)}</span><Progress value={done / list.length} /></div>
      <div
        className="reader-body tap"
        onClick={() => { if (!touch.current?.moved) count(); }}
        onTouchStart={e => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, moved: false }; }}
        onTouchMove={e => { const t = touch.current; if (t && (Math.abs(e.touches[0].clientX - t.x) > 12 || Math.abs(e.touches[0].clientY - t.y) > 12)) t.moved = true; }}
        onTouchEnd={e => {
          const t = touch.current; if (!t) return;
          const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y;
          if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) { if (dx > 0) go(i + 1); else go(i - 1); }
          window.setTimeout(() => { touch.current = null; }, 0);
        }}
      >
        <div className="row between" style={{ marginBottom: 8 }}>
          <p className="muted small">{arNum(i + 1)} من {arNum(list.length)}{list[0].s !== s ? ` · ${s.title}` : ''}</p>
          <span className="chip times-chip">{timesLabel(target)}</span>
        </div>
        <p className="dtext">{d.text}</p>
        {s.key === 'evening' && /أَصْبَحْ/.test(d.text) && <p className="small muted">في المساء قولي الصيغة اللي بين القوسين [ وإذا أمسى قال… ].</p>}
        {d.virtue && <p className="virtue">{d.virtue}</p>}
        {d.options && (
          <div className="row" style={{ gap: 8, marginTop: 10 }} onClick={stop}>
            <span className="small">هتقوليها كام مرة؟</span>
            {d.options.map(n => (
              <button key={n} className={'chip' + (target === n ? ' on' : '')} onClick={() => actions.setDhikr(d.id + '@t', n)}>{arNum(n)}</button>
            ))}
          </div>
        )}
        {d.options && <p className="muted small" style={{ marginTop: 6 }}>لو اخترتي {arNum(d.options[0])} وخلصتيها، الذكر بيتحسب متعمل.</p>}
        <div
          className={'tapcount' + (complete ? ' done' : '')}
          style={{ '--p': Math.min(1, value / target) } as React.CSSProperties}
          aria-live="polite"
          aria-label={complete ? 'تمّ' : `فاضل ${arNum(target - value)} من ${arNum(target)}`}
        >
          <b>{complete ? '✓' : arNum(target - value)}</b>
          <span>{complete ? 'تمّ' : value ? `فاضل من ${arNum(target)}` : target === 1 ? 'مرة واحدة' : target <= 10 ? 'مرات' : 'مرة'}</span>
        </div>
        <p className="muted small center">{complete ? 'اضغطي عشان تروحي للي بعده' : 'كل ضغطة في أي مكان في الصفحة بتنقّص واحدة'}</p>
        <p className="src" style={{ marginTop: 14 }}>
          المصدر: حصن المسلم، باب «{s.chapterTitle}»{d.ref ? ` · ${/سورة|آية/.test(d.ref) ? d.ref : 'رواه ' + d.ref}` : ''}
        </p>
      </div>
      <div className="reader-foot" onClick={stop}>
        <div className="row between" style={{ marginBottom: 10 }}>
          <span className="small" style={{ color: 'var(--accent)', fontWeight: 600 }}>{timesLabel(target)}</span>
          <div className="row" style={{ gap: 6 }}>
            {value > 0 && <button className="icon-btn" aria-label="ارجعي واحدة" onClick={() => actions.dhikr(d.id, -1, target)}><Icon name="minus" /></button>}
            <button className="icon-btn" aria-label={fav ? 'شيلي من المفضلة' : 'ضيفي للمفضلة'} aria-pressed={fav} onClick={() => actions.toggleFav(d.id)} style={fav ? { color: 'var(--accent)' } : undefined}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
            </button>
            <button className="icon-btn" aria-label="مشاركة" onClick={share}><Icon name="share" /></button>
          </div>
        </div>
        <div className="row">
          <button className="btn" onClick={() => go(i - 1)} disabled={i === 0}><Icon name="prev" />السابق</button>
          <button className="btn primary grow" onClick={next}>{i === list.length - 1 ? 'خلصت' : 'التالي'}<Icon name="next" /></button>
        </div>
      </div>
    </div>
  );
}

function ReaderTop({ title, back, light, setLight }: { title: string; back: () => void; light: boolean; setLight: (v: boolean) => void }) {
  return (
    <div className="reader-top">
      <button className="icon-btn" onClick={back} aria-label="رجوع"><Icon name="prev" /></button>
      <h2>{title}</h2>
      <button className="icon-btn" onClick={() => setLight(!light)} aria-label="تغيير الإضاءة"><Icon name={light ? 'moon' : 'sun'} /></button>
    </div>
  );
}

function Tasbeeh({ back }: { back: () => void }) {
  const t = useStore(s => s.tasbeeh);
  const reached = t.count > 0 && t.count % t.target === 0;
  const inc = () => { actions.tasbeeh('inc'); vibrate((t.count + 1) % t.target === 0 ? [30, 40, 30] : 12); };
  return (
    <div className="reader">
      <ReaderTop title="السبحة" back={back} light={false} setLight={() => {}} />
      <div className="reader-body tap center" onClick={inc}>
        <div className="seg" style={{ justifyContent: 'center' }} onClick={e => e.stopPropagation()}>
          {[33, 99, 100, 1000].map(n => <button key={n} className={'chip' + (t.target === n ? ' on' : '')} onClick={() => actions.tasbeeh({ target: n })}>{arNum(n)}</button>)}
        </div>
        <div className="tasbeeh" aria-live="polite">{arNum(t.count)}</div>
        <p className="muted">{reached ? `كمّلتي ${arNum(t.target)} ✓` : `الهدف ${arNum(t.target)}`}</p>
        <p className="muted small">إجمالي تسبيحاتك: {arNum(t.total)}</p>
        <p className="muted small">اضغطي في أي مكان في الصفحة عشان تسبّحي</p>
        <button className="btn soft" style={{ marginTop: 10 }} onClick={e => { e.stopPropagation(); actions.tasbeeh('reset'); }}>صفّري العداد</button>
      </div>
    </div>
  );
}
