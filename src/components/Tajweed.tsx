import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { LEGEND, loadTajweed, parseTajweed, RULES, TAJWEED_SOURCE } from '../lib/tajweed';

/** Loads the tajweed text only when the colour setting is on. */
export function useTajweed(): string[][] | null {
  const on = useStore(s => s.settings.tajweed);
  const [d, setD] = useState<string[][] | null>(null);
  useEffect(() => { if (on && !d) loadTajweed().then(setD).catch(() => undefined); }, [on, d]);
  return on ? d : null;
}

export function TajweedText({ src }: { src: string }) {
  return <>{parseTajweed(src).map((g, i) => g.r && RULES[g.r] ? <span key={i} className={RULES[g.r].cls}>{g.t}</span> : <span key={i}>{g.t}</span>)}</>;
}

export function TajweedLegend() {
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="tj-legend">
        {LEGEND.map(l => <span key={l.cls}><i className={'tj-sw ' + l.cls} />{l.name}</span>)}
      </div>
      <p className="src">{TAJWEED_SOURCE}</p>
    </div>
  );
}
