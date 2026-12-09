import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Progress, Sheet } from '../components/ui';
import { actions, useStore } from '../store';
import { arNum, dayKey } from '../lib/date';
import { ADHKAR, ADHKAR_SOURCE, Dhikr, DhikrSection, MAIN_SECTIONS, section, SITUATION_SECTIONS } from '../data/adhkar';
import { adhkarDone } from '../lib/stats';

export function Adhkar({ sectionKey, setSection }: { sectionKey: string; setSection: (k: string) => void }) {
  const [about, setAbout] = useState(false);
  const favs = useStore(s => s.favorites);
  const tabs = [...MAIN_SECTIONS.map(k => [k, section(k).title]), ['favorites', 'المفضلة'], ['situations', 'أدعية مواقف'], ['tasbeeh', 'السبحة']];
  return (
    <div>
      <header className="top">
        <div><h1>الأذكار</h1><p className="muted small">من كتاب حصن المسلم</p></div>
        <button className="icon-btn" onClick={() => setAbout(true)} aria-label="عن المصدر"><Icon name="note" /></button>
      </header>
      <div className="seg" style={{ marginBottom: 12 }}>
        {tabs.map(([k, l]) => <button key={k} className={'chip' + (sectionKey === k ? ' on' : '')} onClick={() => setSection(k)}>{l}</button>)}
      </div>
      {sectionKey === 'tasbeeh' ? <Tasbeeh /> :
        sectionKey === 'situations' ? SITUATION_SECTIONS.map(k => <SectionView key={k} s={section(k)} compact />) :
        sectionKey === 'favorites' ? <FavView ids={favs} /> :
        <SectionView s={section(sectionKey) ?? section('morning')} />}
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

function SectionView({ s, compact }: { s: DhikrSection; compact?: boolean }) {
  const today = dayKey();
  const rec = useStore(st => st.adhkar[today]);
  const done = adhkarDone(rec, s.items);
  return (
    <section style={{ marginBottom: 16 }}>
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between"><h2>{s.title}</h2><span className="muted small">{arNum(done)} / {arNum(s.items.length)}</span></div>
        <div style={{ marginTop: 8 }}><Progress value={done / s.items.length} /></div>
        {s.key === 'evening' && <p className="muted small" style={{ marginTop: 8 }}>في المساء قولي الصيغة اللي مكتوبة بين القوسين [ وإذا أمسى قال… ] بدل صيغة الصباح.</p>}
        {done === s.items.length && !compact && <p className="small" style={{ marginTop: 8, color: 'var(--green)' }}>تمّت أذكارك. ربنا يتقبل.</p>}
      </div>
      <div className="stack">
        {s.items.map(d => <DhikrCard key={d.id} d={d} s={s} value={rec?.[d.id] ?? 0} />)}
      </div>
    </section>
  );
}

function DhikrCard({ d, s, value }: { d: Dhikr; s: DhikrSection; value: number }) {
  const favs = useStore(st => st.favorites);
  const fav = favs.includes(d.id);
  const done = value >= d.count;
  return (
    <article className={'card dhikr' + (done ? ' done' : '')}>
      <p className="txt">{d.text}</p>
      {d.virtue && <p className="small muted">الفضل: {d.virtue}</p>}
      <div className="row between">
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn" aria-label={fav ? 'شيلي من المفضلة' : 'ضيفي للمفضلة'} aria-pressed={fav} onClick={() => actions.toggleFav(d.id)} style={fav ? { color: 'var(--accent)' } : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
          </button>
          {value > 0 && <button className="icon-btn" aria-label="ارجعي واحدة" onClick={() => actions.dhikr(d.id, -1, d.count)}><Icon name="minus" /></button>}
        </div>
        <button className={'counter' + (done ? ' done' : '')} onClick={() => { if (!done) { actions.dhikr(d.id, 1, d.count); try { navigator.vibrate?.(10); } catch { /* */ } } }} aria-label={done ? 'تم' : `عدّي. ${value} من ${d.count}`}>
          {done ? '✓' : arNum(value)}<small>{d.count > 1 ? `من ${arNum(d.count)}` : done ? 'تم' : 'مرة'}</small>
        </button>
      </div>
      <p className="src">
        المصدر: حصن المسلم، باب «{s.chapterTitle}»{d.ref ? ` · ${/سورة|آية/.test(d.ref) ? d.ref : 'رواه ' + d.ref}` : ''}
        {!(d.ref && /سورة|آية/.test(d.ref)) && <><br />درجة الحديث: موضّحة في حاشية الكتاب، ولسه ما اتضافتش هنا.</>}
      </p>
    </article>
  );
}

function FavView({ ids }: { ids: string[] }) {
  const today = dayKey();
  const rec = useStore(st => st.adhkar[today]);
  const items = ADHKAR.flatMap(s => s.items.filter(i => ids.includes(i.id)).map(i => ({ i, s })));
  if (!items.length) return <div className="card empty">مجموعتك الخاصة فاضية. اضغطي على القلب جنب أي ذكر عشان يتضاف هنا.</div>;
  return <div className="stack">{items.map(({ i, s }) => <DhikrCard key={i.id} d={i} s={s} value={rec?.[i.id] ?? 0} />)}</div>;
}

function Tasbeeh() {
  const t = useStore(s => s.tasbeeh);
  const reached = t.count > 0 && t.count % t.target === 0;
  return (
    <div className="card center">
      <div className="seg" style={{ justifyContent: 'center' }}>
        {[33, 99, 100, 1000].map(n => <button key={n} className={'chip' + (t.target === n ? ' on' : '')} onClick={() => actions.tasbeeh({ target: n })}>{arNum(n)}</button>)}
      </div>
      <button className="tasbeeh" onClick={() => { actions.tasbeeh('inc'); try { navigator.vibrate?.(reached ? [30, 40, 30] : 12); } catch { /* not supported */ } }} aria-label="سبّحي">
        {arNum(t.count)}
      </button>
      <p className="muted">{reached ? `كمّلتي ${arNum(t.target)} ✓` : `الهدف ${arNum(t.target)}`}</p>
      <p className="muted small">إجمالي تسبيحاتك: {arNum(t.total)}</p>
      <button className="btn soft" style={{ marginTop: 10 }} onClick={() => actions.tasbeeh('reset')}>صفّري العداد</button>
    </div>
  );
}
