import { useEffect, useMemo, useState } from 'react';
import { Icon } from './Icon';
import { Progress, Sheet } from './ui';
import { toast } from '../hooks';
import { arNum } from '../lib/date';
import { SURAHS, Verse } from '../lib/quran';
import { Quarter, RECITERS, ReciterKey } from '../lib/hifz';
import { bytesPerLetter, cancel, download, Job, letters, offlineAudioSupported, rangeInfo, removeSurah, resume, useAudioState } from '../lib/audio';

/** Sizes in Arabic: «٨٫٥ ميجا». */
function mb(bytes: number): string {
  const m = bytes / 1e6;
  if (m >= 1000) return `${arNum(+(m / 1000).toFixed(1))} جيجا`;
  return `${arNum(m < 10 ? Math.max(0.1, +m.toFixed(1)) : Math.round(m))} ميجا`;
}

const STOPPED: Record<Exclude<Job['status'], 'running'>, string> = {
  waiting: 'النت وقف. اللي نزل محفوظ، وهكمّل لوحدي أول ما النت يرجع.',
  full: 'مساحة الموبايل مش مكفية. فضّي شوية مساحة، أو امسحي سورة من تحميلاتك، وبعدها كمّلي.',
  failed: 'مصدر الصوت مش راضي يديني الملف ده دلوقتي. اللي نزل محفوظ، وجرّبي تكمّلي كمان شوية.',
};

export function OfflineAudio({ reciter, unit, unitName, single, data }: { reciter: ReciterKey; unit: Quarter; unitName: string; single: boolean; data: Verse[][] | null }) {
  const { saved, job, ready } = useAudioState();
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState<string | null>(null);
  const [free, setFree] = useState<number | null>(null);

  const letterMap = useMemo(() => {
    const m = new Map<string, number>();
    data?.forEach(pg => pg.forEach(([s, a, t]) => m.set(`${s}:${a}`, letters(t))));
    return m;
  }, [data]);
  const lettersOf = (s: number, a: number) => letterMap.get(`${s}:${a}`) ?? 0;
  const count = Object.keys(saved).length;
  const rate = useMemo(() => bytesPerLetter(saved, reciter, lettersOf), [Math.floor(count / 10), reciter, letterMap]);

  useEffect(() => { navigator.storage?.estimate?.().then(e => setFree((e.quota ?? 0) - (e.usage ?? 0))).catch(() => undefined); }, [!!job]);

  if (!offlineAudioSupported() || !ready) return null;

  /** Rough size of what is still missing from a range, or null when there is nothing to base it on. */
  const missing = (s: number, from: number, to: number): number | null => {
    if (!rate || !letterMap.size) return null;
    let n = 0;
    for (let a = from; a <= to; a++) if (!rangeInfo(saved, reciter, s, a, a).done) n += lettersOf(s, a);
    return n * rate;
  };
  const about = (b: number | null) => (b ? ` (حوالي ${mb(b)})` : '');

  const get = async (s: number, from: number, to: number, name: string) => {
    const need = missing(s, from, to);
    if (need && free !== null && free > 0 && need > free) { toast('المساحة الفاضية مش مكفية للتحميل ده'); return; }
    if (await download(reciter, s, from, to)) toast(`${name} بقت معاكي من غير نت ✓`);
  };

  const surah = SURAHS[unit.s - 1];
  const whole = rangeInfo(saved, reciter, unit.s, 1, surah.ayahs);
  const part = rangeInfo(saved, reciter, unit.s, unit.from, unit.to);
  const full = whole.done === whole.total;
  const busy = job?.status === 'running';
  const who = RECITERS.find(r => r.key === reciter)!.name;

  const mine: { r: typeof RECITERS[number]; s: number; done: number; total: number; bytes: number }[] = [];
  for (const r of RECITERS) for (const x of SURAHS) {
    const i = rangeInfo(saved, r.key, x.n, 1, x.ayahs);
    if (i.done) mine.push({ r, s: x.n, ...i });
  }
  const totalBytes = mine.reduce((n, x) => n + x.bytes, 0);
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;

  const jobView = job && (
    <div className="stack" style={{ gap: 8 }} role="status">
      <div className="row between small">
        <b>سورة {SURAHS[job.s - 1].name}{job.to - job.from + 1 < SURAHS[job.s - 1].ayahs ? ` (${arNum(job.from)}–${arNum(job.to)})` : ''}</b>
        <span>{arNum(job.done)} من {arNum(job.total)} آية · {mb(job.bytes)}</span>
      </div>
      <Progress value={job.done / job.total} />
      <p className="muted small">{job.status === 'running' ? 'سيبي رفيق مفتوح لحد ما يخلص. ولو وقف، هتكمّلي من نفس المكان.' : STOPPED[job.status]}</p>
      <div className="row">
        {job.status !== 'running' && <button className="btn primary grow" onClick={resume}><Icon name="download" />كمّلي التحميل</button>}
        <button className="btn grow" onClick={cancel}>{job.status === 'running' ? 'وقّفي التحميل' : 'مش دلوقتي'}</button>
      </div>
    </div>
  );

  return (
    <>
    <section className="card">
      <div className="card-h">
        <h2><span className="ic c4"><Icon name="download" /></span>اسمعي من غير نت</h2>
        {full && <span className="chip on">السورة معاكي ✓</span>}
      </div>
      {job ? jobView : full ? (
        <p className="small">سورة {surah.name} كلها بصوت {who} على موبايلك ({mb(whole.bytes)}). شغّليها في أي وقت، حتى لو مفيش نت.</p>
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          <p className="muted small">حمّليها مرة واحدة، واسمعيها في أي مكان بصوت {who}.</p>
          {whole.done > 0 && (
            <>
              <div className="small">معاكي {arNum(whole.done)} من {arNum(whole.total)} آية · {mb(whole.bytes)}</div>
              <Progress value={whole.done / whole.total} />
            </>
          )}
          {!single && (part.done === part.total
            ? <p className="small"><b>{unitName} معاكي من غير نت ✓</b></p>
            : <button className="btn primary block" onClick={() => get(unit.s, unit.from, unit.to, unitName)}><Icon name="download" />حمّلي {unitName}{about(missing(unit.s, unit.from, unit.to))}</button>)}
          <button className={'btn block' + (single ? ' primary' : '')} onClick={() => get(unit.s, 1, surah.ayahs, `سورة ${surah.name}`)}>
            <Icon name="download" />{whole.done ? 'كمّلي' : 'حمّلي'} سورة {surah.name}{single ? '' : ' كلها'}{about(missing(unit.s, 1, surah.ayahs))}
          </button>
          {ios && !standalone && <p className="muted small">مهم: حمّلي من رفيق اللي على الشاشة الرئيسية، مش من المتصفح، لأن كل واحد فيهم ليه مساحة لوحده.</p>}
        </div>
      )}
      <button className="btn soft block" style={{ marginTop: 10 }} onClick={() => setOpen(true)}><Icon name="list" />تحميلاتي وباقي السور{totalBytes ? ` · ${mb(totalBytes)}` : ''}</button>
    </section>

      {/* outside the card: its blur would trap the sheet inside it */}
      <Sheet open={open} onClose={() => { setOpen(false); setAsking(null); }} title="السور من غير نت">
        {job && <div style={{ marginBottom: 14 }}>{jobView}</div>}
        <h3 style={{ marginBottom: 4 }}>على موبايلك{totalBytes ? ` (${mb(totalBytes)})` : ''}</h3>
        {!mine.length && <p className="muted small">لسه مفيش سور متحمّلة.</p>}
        <div className="list">
          {mine.map(x => {
            const k = `${x.r.key}:${x.s}`;
            const name = SURAHS[x.s - 1].name;
            return (
              <div className="li" key={k}>
                <span className="grow">سورة {name}<br /><span className="muted small">{x.r.name} · {x.done === x.total ? 'كاملة' : `${arNum(x.done)} من ${arNum(x.total)} آية`} · {mb(x.bytes)}</span></span>
                {asking === k ? (
                  <>
                    <button className="chip warn" onClick={async () => { await removeSurah(x.r.key, x.s); setAsking(null); toast(`اتمسح صوت سورة ${name}. حفظك زي ما هو`); }}>امسحي</button>
                    <button className="chip" onClick={() => setAsking(null)}>لأ</button>
                  </>
                ) : <button className="chip" disabled={busy} aria-label={`امسحي صوت سورة ${name}`} onClick={() => setAsking(k)}>مسح</button>}
              </div>
            );
          })}
        </div>
        <h3 style={{ margin: '16px 0 4px' }}>حمّلي سورة</h3>
        <p className="muted small">بصوت {who}. تقدري تغيّري القارئ من صفحة الحفظ.</p>
        <div className="list">
          {SURAHS.map(x => {
            const i = rangeInfo(saved, reciter, x.n, 1, x.ayahs);
            const done = i.done === i.total;
            const size = done ? null : missing(x.n, 1, x.ayahs);
            return (
              <button key={x.n} disabled={busy || done} onClick={() => get(x.n, 1, x.ayahs, `سورة ${x.name}`)}>
                <span className="num">{arNum(x.n)}</span>
                <span className="grow">سورة {x.name}<br /><span className="muted small">{arNum(x.ayahs)} آية{size ? ` · حوالي ${mb(size)}` : ''}</span></span>
                {done ? <span className="chip on">معاكي ✓</span> : <Icon name="download" size={20} />}
              </button>
            );
          })}
        </div>
      </Sheet>
    </>
  );
}
