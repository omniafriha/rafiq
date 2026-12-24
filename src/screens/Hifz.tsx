import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Progress, Sheet, StatsBar } from '../components/ui';
import { streakOf } from '../lib/stats';
import { TajweedLegend, TajweedText, useTajweed } from '../components/Tajweed';
import { celebrate } from '../components/Celebrate';
import { useVoiceTasmee } from '../components/VoiceTasmee';
import { toast } from '../hooks';
import { actions, useStore } from '../store';
import { arNum, dayKey } from '../lib/date';
import { ayahNumber, loadQuran, SURAHS, Verse } from '../lib/quran';
import { audioUrl, AUDIO_SOURCE, ayatOf, currentQuarter, memorized, planWeek, Quarter, RECITERS, ReciterKey, unitKey, unitsOf } from '../lib/hifz';
import { playable, silence } from '../lib/audio';
import { OfflineAudio } from '../components/OfflineAudio';

type Ayah = [number, number];

/** Tarteel-style player: plays a range of ayat, repeating each ayah and the whole range. */
function useRecitation(reciter: ReciterKey) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const loaded = useRef(''); // the ayah file now inside the audio element (saved copy or online)
  const [list, setList] = useState<Ayah[]>([]);
  const [i, setI] = useState(0);
  const [rep, setRep] = useState(0);
  const [round, setRound] = useState(0);
  const [times, setTimes] = useState(1);
  const [rounds, setRounds] = useState(1); // 0 = keep repeating
  const [rate, setRate] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [label, setLabel] = useState('');
  const [err, setErr] = useState(false);

  useEffect(() => {
    const a = new Audio();
    a.preload = 'auto';
    audio.current = a;
    return () => { a.pause(); a.src = ''; };
  }, []);

  useEffect(() => { if (audio.current) audio.current.playbackRate = rate; }, [rate, i, rep]);

  useEffect(() => {
    const a = audio.current;
    if (!a || !list.length || !playing) return;
    const [s, n] = list[i];
    const url = audioUrl(reciter, s, n);
    let live = true;
    const go = (src: string) => {
      if (!live) return;
      if (loaded.current !== url) { a.src = src; loaded.current = url; }
      a.playbackRate = rate;
      a.play().catch(e => { if (live && e?.name !== 'AbortError') { loaded.current = ''; setErr(true); setPlaying(false); } });
    };
    setErr(false);
    const src = loaded.current === url ? '' : playable(url);
    if (typeof src === 'string') go(src); else src.then(go);
    if (i + 1 < list.length) playable(audioUrl(reciter, ...list[i + 1])); // have the next saved ayah ready, so there is no gap
    const end = () => {
      if (loaded.current !== url) return; // the silent start, not the ayah
      if (rep + 1 < times) { setRep(rep + 1); a.currentTime = 0; a.play().catch(() => setPlaying(false)); return; }
      setRep(0);
      if (i + 1 < list.length) { setI(i + 1); return; }
      if (rounds === 0 || round + 1 < rounds) { setRound(round + 1); setI(0); if (list.length === 1) { a.currentTime = 0; a.play().catch(() => setPlaying(false)); } return; }
      setPlaying(false); setI(0); setRound(0);
      toast('خلصت التلاوة. بارك الله فيكي');
    };
    const fail = () => { if (loaded.current !== url) return; loaded.current = ''; setErr(true); setPlaying(false); };
    a.addEventListener('ended', end);
    a.addEventListener('error', fail);
    return () => { live = false; a.removeEventListener('ended', end); a.removeEventListener('error', fail); };
  }, [list, i, rep, round, times, rounds, playing, reciter]);

  useEffect(() => { if (!playing) audio.current?.pause(); }, [playing]);

  return {
    list, i, playing, label, err, times, setTimes, rounds, setRounds, rate, setRate, round,
    current: list.length ? list[i] : null,
    start(l: Ayah[], name: string, from = 0) {
      const a = audio.current;
      const url = audioUrl(reciter, ...l[from]);
      if (a && loaded.current !== url && typeof playable(url) !== 'string') { loaded.current = ''; a.src = silence(); a.play().catch(() => undefined); }
      setList(l); setI(from); setRep(0); setRound(0); setLabel(name); setPlaying(true);
    },
    toggle() { setPlaying(p => !p); },
    stop() { setPlaying(false); setList([]); setI(0); setRep(0); setRound(0); },
    skip(d: number) { setRep(0); setI(x => Math.min(list.length - 1, Math.max(0, x + d))); },
  };
}

export function Hifz({ openPage, back }: { openPage: (p: number) => void; back: () => void }) {
  const h = useStore(s => s.hifz);
  const hifzDays = [...new Set(Object.values(h.done).map(ts => dayKey(new Date(ts))))].sort();
  const reciter = useStore(s => s.settings.reciter);
  const tjOn = useStore(s => s.settings.tajweed);
  const tj = useTajweed();
  const [data, setData] = useState<Verse[][] | null>(null);
  const today = dayKey();
  const units = useMemo(() => unitsOf(h.surah), [h.surah]);
  const cur = currentQuarter(h, units);
  const [selN, setSelN] = useState<number | null>(null);
  const unit: Quarter = units.find(u => u.n === selN) ?? cur ?? units[units.length - 1];
  const doneHere = units.filter(u => h.done[unitKey(u)]).length;
  const mem = memorized(h);
  const week = Math.max(1, planWeek(h, today));
  const player = useRecitation(reciter);
  const [mode, setMode] = useState<'read' | 'test'>('read');
  const [shown, setShown] = useState<Record<string, number>>({}); // test mode: words revealed per ayah
  const [checked, setChecked] = useState<Record<number, 'ok' | 'again'>>({});
  const [pick, setPick] = useState(false);
  const [legend, setLegend] = useState(false);
  const sName = SURAHS[h.surah - 1].name;
  const single = units.length === 1;
  const unitName = (q: Quarter) => single ? `سورة ${SURAHS[q.s - 1].name}` : `الربع ${arNum(q.n)}`;

  useEffect(() => { loadQuran().then(setData).catch(() => undefined); }, []);
  useEffect(() => { setShown({}); setChecked({}); }, [unit.s, unit.n, mode]);

  const text = useMemo(() => {
    const m = new Map<number, string>();
    data?.forEach(pg => pg.forEach(([s, a, t]) => { if (s === unit.s) m.set(a, t); }));
    return m;
  }, [data, unit.s]);

  const ayat: Ayah[] = ayatOf([unit]);
  const unitDone = !!h.done[unitKey(unit)];
  const okCount = Object.values(checked).filter(v => v === 'ok').length;
  const voice = useVoiceTasmee(
    mode === 'test' && !!data, ayat, text, shown,
    (k, n) => setShown(x => ({ ...x, [k]: Math.max(x[k] ?? 0, n) })),
    (a, v) => setChecked(c => ({ ...c, [a]: v })),
  );

  const markDone = () => {
    actions.hifzDone(unitKey(unit), true);
    celebrate({ title: 'ما شاء الله تبارك الله!', body: `${unitName(unit)} من سورة ${sName} اتحفظ. ربنا يثبّته في قلبك ويجعله حجة لك.` });
    setSelN(null);
  };

  return (
    <div className="stack" style={{ gap: 14, paddingBottom: player.list.length ? 90 : 0 }}>
      <header className="top" style={{ marginBottom: 0 }}>
        <div>
          <h1>جزء الحفظ</h1>
          <button className="surah-pick" onClick={() => setPick(true)}>سورة {sName} <Icon name="down" size={16} /></button>
        </div>
        <button className="icon-btn" onClick={back} aria-label="رجوع"><Icon name="prev" /></button>
      </header>
      <StatsBar items={[
        { icon: 'flame', value: arNum(streakOf(hifzDays, dayKey())), label: 'يوم ورا بعض' },
        { icon: 'check', value: arNum(Object.keys(h.done).length), label: 'ربع اتحفظ' },
        { icon: 'calendar', value: arNum(hifzDays.length), label: 'يوم حفظ' },
      ]} />

      <section className="card hero luxe">
        <div className="row between">
          <span className="badge-gold">الأسبوع {arNum(week)}</span>
          <span className="small">{arNum(doneHere)} من {arNum(units.length)} {single ? '' : 'ربع'}</span>
        </div>
        {cur ? (
          <>
            <p className="small" style={{ marginTop: 12, opacity: .85 }}>{single ? 'حفظ الأسبوع ده' : 'ربع الأسبوع ده'}</p>
            <h2 style={{ fontSize: 25 }}>{unitName(cur)}: الآيات {arNum(cur.from)} – {arNum(cur.to)}</h2>
            <p className="small" style={{ opacity: .85 }}>من صفحة {arNum(cur.page)} في المصحف · {arNum(cur.to - cur.from + 1)} آية</p>
          </>
        ) : (
          <>
            <h2 style={{ fontSize: 25, marginTop: 12 }}>ختمتي حفظ سورة {sName} 🌟</h2>
            <p className="small" style={{ opacity: .85 }}>ما شاء الله. اختاري السورة الجاية من فوق، وكمّلي مراجعة بالسماع.</p>
          </>
        )}
        <div style={{ marginTop: 14 }}><Progress value={doneHere / units.length} /></div>
      </section>

      <section className="card">
        <div className="card-h">
          <h2><span className="ic c3"><Icon name="book" /></span>{unitName(unit)} <span className="muted small">({arNum(unit.from)}–{arNum(unit.to)})</span></h2>
          {unitDone && <span className="chip on">محفوظ ✓</span>}
        </div>
        <div className="seg2" role="tablist">
          <button role="tab" aria-selected={mode === 'read'} className={mode === 'read' ? 'on' : ''} onClick={() => setMode('read')}><Icon name="eye" size={18} />قراءة وسماع</button>
          <button role="tab" aria-selected={mode === 'test'} className={mode === 'test' ? 'on' : ''} onClick={() => setMode('test')}><Icon name="eyeoff" size={18} />تسميع</button>
        </div>
        {mode === 'test' && <p className="muted small" style={{ marginTop: 8 }}>الآيات مستخبية. سمّعي من حفظك، واضغطي على الآية تكشفي كلمة كلمة لو احتجتي. وبعدها علّمي: صح ولا محتاجة مراجعة. أو سمّعي بصوتك والتطبيق يتابع معاكي.</p>}
        {mode === 'test' && data && voice.panel}
        {mode === 'read' && <p className="muted small" style={{ marginTop: 8 }}>اضغطي على أي آية تسمعيها وتكرريها. {tjOn && <button className="linkish" onClick={() => setLegend(true)}>معنى ألوان التجويد</button>}</p>}

        <div className="mushaf hifz-text" style={{ marginTop: 10 }}>
          {!data && <p className="empty">بيتحمّل…</p>}
          {data && mode === 'read' && (
            <div className="qtext">
              {ayat.map(([s, a], idx) => {
                const playingNow = player.current && player.current[0] === s && player.current[1] === a;
                return (
                  <span key={a} className={'ayah' + (playingNow ? ' sel' : '')} onClick={() => player.start(ayat, unitName(unit), idx)}>
                    {tj ? <TajweedText src={tj[s - 1][a - 1]} /> : text.get(a)} <span className="ayah-n">{ayahNumber(a)}</span>{' '}
                  </span>
                );
              })}
            </div>
          )}
          {data && mode === 'test' && ayat.map(([s, a], ai) => {
            const words = (text.get(a) ?? '').split(/\s+/);
            const k = `${s}:${a}`;
            const n = shown[k] ?? 0;
            return (
              <div key={a} data-ayah={a} className={'test-ayah' + (checked[a] ? ' ' + checked[a] : '') + (voice.isCurrent(ai) ? ' tas-cur' : '')}>
                <div className="qtext" onClick={() => setShown(x => ({ ...x, [k]: Math.min(words.length, n + 1) }))}>
                  {words.map((w, wi) => {
                    if (wi >= n) return <span key={wi} className="hidden-word" aria-hidden="true">{w} </span>;
                    const c = voice.wordClass(k, wi);
                    return <span key={wi} className={c || undefined} aria-hidden={c.startsWith('hidden-word') || undefined}>{w} </span>;
                  })}
                  <span className="ayah-n">{ayahNumber(a)}</span>
                </div>
                <div className="row wrap" style={{ gap: 6 }}>
                  <button className="chip" onClick={() => setShown(x => ({ ...x, [k]: words.length }))}>اكشفي الآية</button>
                  <button className="chip" onClick={() => player.start([[s, a]], `آية ${arNum(a)}`)}><Icon name="play" size={14} /> اسمعيها</button>
                  <button className={'chip' + (checked[a] === 'ok' ? ' on' : '')} onClick={() => setChecked(c => ({ ...c, [a]: 'ok' }))}>صح ✓</button>
                  <button className={'chip' + (checked[a] === 'again' ? ' warn' : '')} onClick={() => setChecked(c => ({ ...c, [a]: 'again' }))}>محتاجة مراجعة</button>
                </div>
              </div>
            );
          })}
        </div>

        {mode === 'test' && okCount > 0 && <p className="small" style={{ marginTop: 8 }}>سمّعتي {arNum(okCount)} من {arNum(ayat.length)} آية صح.</p>}

        <div className="row wrap" style={{ marginTop: 12 }}>
          <button className="btn primary grow" onClick={() => player.start(ayat, unitName(unit))}><Icon name="play" />شغّلي {single ? 'السورة' : 'الربع'} كله</button>
          <button className="btn" onClick={() => openPage(unit.page)}><Icon name="book" />المصحف</button>
        </div>
        <div className="opts">
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="small muted">كرري كل آية:</span>
            {[1, 3, 5, 10].map(n => <button key={n} className={'chip' + (player.times === n ? ' on' : '')} onClick={() => player.setTimes(n)}>{arNum(n)}×</button>)}
          </div>
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="small muted">كرري المقطع كله:</span>
            {[1, 2, 3, 0].map(n => <button key={n} className={'chip' + (player.rounds === n ? ' on' : '')} onClick={() => player.setRounds(n)}>{n ? arNum(n) + '×' : 'على طول'}</button>)}
          </div>
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="small muted">السرعة:</span>
            {[0.75, 1, 1.25].map(n => <button key={n} className={'chip' + (player.rate === n ? ' on' : '')} onClick={() => player.setRate(n)}>{n === 1 ? 'عادية' : n < 1 ? 'أبطأ' : 'أسرع'}</button>)}
          </div>
          <div className="field">
            <label htmlFor="reciter">القارئ</label>
            <select id="reciter" value={reciter} onChange={e => actions.settings({ reciter: e.target.value as ReciterKey })}>
              {RECITERS.map(r => <option key={r.key} value={r.key}>{r.name}</option>)}
            </select>
          </div>
        </div>

        {!unitDone
          ? <button className="btn gold block lg" style={{ marginTop: 12 }} onClick={markDone}><Icon name="check" />حفظته الحمد لله</button>
          : <button className="btn soft block" style={{ marginTop: 12 }} onClick={() => actions.hifzDone(unitKey(unit), false)}>شيلي علامة «محفوظ»</button>}
      </section>

      <OfflineAudio reciter={reciter} unit={unit} unitName={unitName(unit)} single={single} data={data} />

      <section className="card">
        <div className="card-h"><h2><span className="ic c2"><Icon name="headphones" /></span>اسمعي كل اللي حفظتيه</h2></div>
        {mem.length ? (
          <>
            <p className="muted small">{arNum(ayatOf(mem).length)} آية محفوظة من {arNum(new Set(mem.map(q => q.s)).size)} {new Set(mem.map(q => q.s)).size === 1 ? 'سورة' : 'سور'}. سماعها كل يوم بيثبّت الحفظ.</p>
            <button className="btn primary block" style={{ marginTop: 10 }} onClick={() => { player.start(ayatOf(mem), 'كل المحفوظ'); actions.saveReview(today, { listened: true }); }}><Icon name="play" />شغّلي المحفوظ كله</button>
          </>
        ) : <p className="muted small">لما تعلّمي على جزء إنه اتحفظ، هيظهر هنا وتقدري تسمعيه كله ورا بعض.</p>}
        <p className="src" style={{ marginTop: 10 }}>{AUDIO_SOURCE}</p>
      </section>

      {!single && (
        <section className="card">
          <div className="card-h"><h2><span className="ic c6"><Icon name="list" /></span>أرباع سورة {sName}</h2></div>
          <p className="muted small" style={{ marginBottom: 10 }}>اضغطي على أي ربع تفتحيه. ولو حفظتيه قبل كده، افتحيه وعلّمي عليه.</p>
          <div className="qgrid">
            {units.map(q => {
              const done = !!h.done[unitKey(q)];
              return (
                <button key={q.n} className={'qcell' + (done ? ' done' : '') + (cur?.n === q.n ? ' cur' : '') + (unit.n === q.n ? ' sel' : '')} onClick={() => setSelN(q.n)}>
                  <b>{arNum(q.n)}</b><span>{arNum(q.from)}–{arNum(q.to)}</span>
                </button>
              );
            })}
          </div>
          <div className="legend" style={{ marginTop: 10 }}>
            <span className="row" style={{ gap: 5 }}><i className="dot" style={{ background: 'var(--green)' }} />محفوظ</span>
            <span className="row" style={{ gap: 5 }}><i className="dot" style={{ background: 'var(--accent2)' }} />ربع الأسبوع</span>
          </div>
        </section>
      )}

      {player.list.length > 0 && (
        <div className="player" role="region" aria-label="مشغل التلاوة">
          <div className="grow">
            <b>{player.label}</b>
            <div className="small muted">{player.err ? 'الآية دي مش متحمّلة على الموبايل، ومحتاجة نت.' : player.current ? `${SURAHS[player.current[0] - 1].name} · آية ${arNum(player.current[1])}${player.rounds !== 1 ? ` · مرة ${arNum(player.round + 1)}` : ''}` : ''}</div>
          </div>
          <button className="icon-btn" onClick={() => player.skip(-1)} aria-label="الآية اللي فاتت"><Icon name="prev" /></button>
          <button className="icon-btn play" onClick={player.toggle} aria-label={player.playing ? 'إيقاف مؤقت' : 'تشغيل'}><Icon name={player.playing ? 'pause' : 'play'} /></button>
          <button className="icon-btn" onClick={() => player.skip(1)} aria-label="الآية اللي بعدها"><Icon name="next" /></button>
          <button className="icon-btn" onClick={player.stop} aria-label="قفل المشغل"><Icon name="close" /></button>
        </div>
      )}

      <Sheet open={pick} onClose={() => setPick(false)} title="اختاري سورة الحفظ">
        <p className="muted small" style={{ marginBottom: 8 }}>اللي حفظتيه من أي سورة بيفضل محفوظ. عدّ الأسابيع هيبدأ من الأسبوع ده.</p>
        <div className="list">
          {SURAHS.map(s => {
            const u = unitsOf(s.n);
            const d = u.filter(q => h.done[unitKey(q)]).length;
            return (
              <button key={s.n} onClick={() => { actions.hifzSurah(s.n, today); setSelN(null); setPick(false); toast(`الحفظ دلوقتي في سورة ${s.name}`); }}>
                <span className="num">{arNum(s.n)}</span>
                <span className="grow">سورة {s.name}<br /><span className="muted small">{arNum(s.ayahs)} آية · {u.length > 1 ? `${arNum(u.length)} أرباع` : 'جزء واحد'}</span></span>
                {d > 0 && <span className="chip on">{d === u.length ? 'محفوظة ✓' : `${arNum(d)}/${arNum(u.length)}`}</span>}
                {s.n === h.surah && <span className="chip gold-chip">الحالية</span>}
              </button>
            );
          })}
        </div>
      </Sheet>
      <Sheet open={legend} onClose={() => setLegend(false)} title="ألوان التجويد"><TajweedLegend /></Sheet>
    </div>
  );
}
