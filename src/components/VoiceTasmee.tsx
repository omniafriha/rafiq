import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { arNum } from '../lib/date';
import { AyahMatcher, MistakeKind, norm } from '../lib/tasmee';

type Ayah = [number, number];
type Mark = { kind: MistakeKind; shown: boolean };
type Item = { a: number; kind: MistakeKind; word: string; said?: string };

/* The browser's speech recognition (Safari: Apple, Chrome: Google). Needs internet. */
type Rec = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null;
  start(): void; abort(): void;
};
const SR: (new () => Rec) | undefined = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : undefined;
export const voiceSupported = !!SR;

const ERRORS: Record<string, string> = {
  'not-allowed': 'محتاجة تسمحي باستخدام المايك. من إعدادات الموبايل ← Safari ← المايكروفون.',
  'service-not-allowed': 'التسميع بالصوت مش متاح هنا. جرّبي تفتحي رفيق من Safari نفسه، واتأكدي إن Siri والإملاء مفعّلين.',
  network: 'التسميع بالصوت محتاج نت. اتأكدي من النت وجرّبي تاني.',
  'audio-capture': 'مش لاقي مايك شغال.',
  'language-not-supported': 'العربي مش مدعوم في المتصفح ده.',
};

const count = (c: number) => c === 1 ? 'غلطة واحدة' : c === 2 ? 'غلطتين' : arNum(c) + (c <= 10 ? ' غلطات' : ' غلطة');

/**
 * تسميع بالصوت for the memorization test mode. She recites; each hidden word
 * appears when she says it. Mistakes stay hidden until the ayah ends, then
 * they turn red and we wait before the next ayah. Correct ayahs go on by themselves.
 */
export function useVoiceTasmee(
  on: boolean,
  ayat: Ayah[],
  text: Map<number, string>,
  shown: Record<string, number>,
  setShown: (k: string, n: number) => void,
  setChecked: (a: number, v: 'ok' | 'again') => void,
) {
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [msg, setMsg] = useState('');
  const [cur, setCur] = useState<number | null>(null); // index in ayat
  const [marks, setMarks] = useState<Record<string, Record<number, Mark>>>({});
  const [items, setItems] = useState<Item[]>([]);

  const r = useRef({
    active: false, paused: false, i: -1, m: null as AyahMatcher | null, rec: null as Rec | null,
    processed: {} as Record<number, number>, silence: 0 as any, restart: 0 as any, ctx: null as AudioContext | null,
    errors: 0, done: 0, all: [] as Item[],
  }).current;
  const latest = useRef({ ayat, text, shown, setShown, setChecked });
  latest.current = { ayat, text, shown, setShown, setChecked };

  const words = (i: number) => (latest.current.text.get(latest.current.ayat[i][1]) ?? '').split(/\s+/);
  const key = (i: number) => { const [s, a] = latest.current.ayat[i]; return `${s}:${a}`; };

  // ---- sounds (made on the phone, no files) ----
  const tone = (f: number, d: number, at = 0) => {
    const c = r.ctx; if (!c) return;
    try {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05);
    } catch { /* no sound */ }
  };

  const scrollTo = (i: number) => requestAnimationFrame(() => {
    const el = document.querySelector(`[data-ayah="${latest.current.ayat[i][1]}"]`);
    const panel = document.querySelector('.tas-panel');
    if (!el) return;
    const top = el.getBoundingClientRect().top - (panel ? Math.max(panel.getBoundingClientRect().bottom, 0) : 0) - 12;
    window.scrollBy({ top, behavior: 'smooth' });
  });

  const syncMarks = (i: number, m: AyahMatcher, show: boolean) => {
    const k = key(i);
    const next: Record<number, Mark> = {};
    m.mistakes.forEach(x => { next[x.idx] = { kind: x.kind, shown: show || x.kind === 'help' }; });
    setMarks(prev => ({ ...prev, [k]: next }));
  };

  const begin = (i: number) => {
    const { ayat } = latest.current;
    while (i < ayat.length && (latest.current.shown[key(i)] ?? 0) >= words(i).length) i++;
    if (i >= ayat.length) { finish(); return false; }
    r.i = i;
    r.m = new AyahMatcher(words(i), i + 1 < ayat.length ? words(i + 1)[0] : '', latest.current.shown[key(i)] ?? 0);
    setCur(i);
    scrollTo(i);
    return true;
  };

  const endAyah = () => {
    const m = r.m!, i = r.i, a = latest.current.ayat[i][1];
    const real = m.mistakes.filter(x => x.kind !== 'help').length;
    latest.current.setChecked(a, m.mistakes.length ? 'again' : 'ok');
    r.done++;
    if (!m.mistakes.length) {
      tone(660, 0.15); tone(880, 0.2, 0.15);
      setMsg(`✓ آية ${arNum(a)} صح، ما شاء الله`);
      if (begin(i + 1)) setMsg(`✓ آية ${arNum(a)} صح، ما شاء الله. كمّلي…`);
      return;
    }
    r.errors += real;
    syncMarks(i, m, true);
    tone(220, 0.3);
    const list = m.mistakes.map(x => ({ a, kind: x.kind, word: m.words[x.idx], said: x.said }));
    r.all = [...r.all, ...list];
    setItems(list);
    setMsg(`آية ${arNum(a)}: ${real ? `فيها ${count(real)}، بصّي على الكلمات الحمرا.` : 'اتكشفلك كلمة.'} ولما تكوني جاهزة دوسي «كمّلي».`);
    pause();
    setTimeout(() => scrollTo(i), 80);
  };

  const after = () => {
    const m = r.m!;
    latest.current.setShown(key(r.i), m.w);
    syncMarks(r.i, m, false);
    clearTimeout(r.silence);
    if (m.done) endAyah();
  };

  const onResult = (e: any) => {
    for (let ri = e.resultIndex; ri < e.results.length; ri++) {
      const res = e.results[ri];
      const toks = String(res[0]?.transcript ?? '').trim().split(/\s+/).filter(t => norm(t));
      let t = r.processed[ri] ?? 0;
      for (; t < toks.length; t++) {
        if (!r.active || r.paused || !r.m) return;
        const before = r.m.w, had = r.m.mistakes.length;
        if (!r.m.feed(toks[t], !res.isFinal)) break;
        if (r.m.w !== before || r.m.mistakes.length !== had || r.m.done) after();
        if (r.paused || !r.active) { r.processed[ri] = t + 1; return; }
      }
      r.processed[ri] = res.isFinal ? toks.length : t;
      if (res.isFinal && r.m && !r.m.done) {
        // she went quiet with only the end of the ayah left
        clearTimeout(r.silence);
        r.silence = setTimeout(() => {
          if (r.active && !r.paused && r.m && r.m.silence()) after();
        }, 3500);
      }
    }
  };

  const listen = () => {
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = onResult;
    rec.onerror = (e: any) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      setMsg(ERRORS[e.error] ?? `حصلت مشكلة في التسميع (${e.error}).`);
      if (e.error !== 'network') stop(true);
    };
    rec.onend = () => {
      if (!r.active || r.paused) return;
      clearTimeout(r.restart);
      r.restart = setTimeout(() => { if (r.active && !r.paused) listen(); }, 250);
    };
    r.processed = {};
    r.rec = rec;
    try { rec.start(); } catch { /* already started */ }
  };

  const quiet = () => {
    clearTimeout(r.silence); clearTimeout(r.restart);
    if (r.rec) { r.rec.onend = null; try { r.rec.abort(); } catch { /* ignore */ } }
    r.rec = null;
  };

  function pause() { r.paused = true; setPaused(true); quiet(); }

  function stop(keepMsg = false) {
    const was = r.active;
    r.active = false; r.paused = false; r.m = null;
    quiet();
    setActive(false); setPaused(false); setCur(null);
    setItems(r.all);
    if (was && !keepMsg) setMsg(r.done ? summary() : '');
  }

  function finish() {
    setMsg('🌟 خلصتي! ' + summary());
    stop(true);
  }

  const summary = () => r.errors ? `كان فيه ${count(r.errors)}. الكلمات الحمرا محتاجة مراجعة.` : 'سمّعتي من غير ولا غلطة. بارك الله فيكي';

  const start = () => {
    if (!SR) return;
    try {
      r.ctx = r.ctx ?? new (window.AudioContext || (window as any).webkitAudioContext)();
      r.ctx?.resume?.();
    } catch { r.ctx = null; }
    r.active = true; r.paused = false; r.errors = 0; r.done = 0;
    setItems([]); r.all = [];
    setActive(true); setPaused(false);
    if (!begin(0)) return;
    setMsg(`🎙️ ابدأي من آية ${arNum(latest.current.ayat[r.i][1])}… أنا سامعاكي`);
    listen();
  };

  const resume = () => {
    if (!r.active) return;
    r.ctx?.resume?.();
    r.paused = false; setPaused(false);
    setItems([]);
    if (!begin(r.i + 1)) return;
    setMsg(`🎙️ آية ${arNum(latest.current.ayat[r.i][1])}… أنا سامعاكي`);
    listen();
  };

  const help = () => {
    if (!r.active || r.paused || !r.m) return;
    r.m.help();
    setMsg(`💡 الكلمة هي «${r.m.words[r.m.w - 1]}». كمّلي…`);
    after();
  };

  // another surah / quarter, or leaving the test mode: stop and forget the marks
  const sig = on && ayat.length ? `${ayat[0][0]}:${ayat[0][1]}-${ayat.length}` : '';
  useEffect(() => { stop(true); setMarks({}); setItems([]); setMsg(''); }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { r.active = false; quiet(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** CSS class for word `wi` of ayah `k` (after it is revealed). */
  const wordClass = (k: string, wi: number) => {
    const m = marks[k]?.[wi];
    if (!m) return '';
    return m.shown ? 'tas-' + m.kind : 'hidden-word tas-wait'; // a mistake stays hidden until the ayah ends
  };
  const isCurrent = (i: number) => active && cur === i;
  const list = items;
  const panel = (
    <div className={'tas-panel' + (active ? ' on' : '') + (paused ? ' paused' : '')}>
      <div className="row wrap" style={{ gap: 8 }}>
        {!active && (
          <button className="btn primary" disabled={!SR} onClick={start}><Icon name="mic" size={18} />سمّعي بصوتك</button>
        )}
        {active && paused && <button className="btn primary" onClick={resume}>كمّلي الآية اللي بعدها ◀</button>}
        {active && !paused && <button className="chip" onClick={help}>مش فاكرة، اكشفي الكلمة</button>}
        {active && (
          <button className="chip" onClick={() => stop()}>
            {paused ? <><Icon name="stop" size={14} /> خلاص كده</> : <><i className="tas-live" /> وقّفي التسميع</>}
          </button>
        )}
      </div>
      {!SR && <p className="small" style={{ marginTop: 8 }}>المتصفح ده مش بيدعم التسميع بالصوت. افتحي رفيق من Safari على الآيفون أو Chrome.</p>}
      {msg && <p className="tas-msg" aria-live="polite">{msg}</p>}
      {list.length > 0 && (!active || paused) && (
        <ul className="tas-list">
          {list.map((x, n) => (
            <li key={n}>آية {arNum(x.a)}: «{x.word}» {x.kind === 'bad' ? `(قلتي «${x.said}»)` : x.kind === 'miss' ? '(اتنسيت)' : '(اتكشفت)'}</li>
          ))}
        </ul>
      )}
      {!active && <p className="muted small" style={{ marginTop: 8 }}>محتاج نت. الصوت بيتبعت لـ Apple أو Google عشان يتحوّل لكلام، ومش بيتسجّل عندنا. الأخطاء بتظهر في آخر كل آية. ده مش بيصحّح التجويد، وممكن يغلط أحيانًا في كلمة صح.</p>}
    </div>
  );

  return { panel, wordClass, isCurrent, active };
}
