import { useEffect, useState } from 'react';

/*
 * Full-screen celebration with confetti and a kind message.
 * Shown when the daily wird, an adhkar section, all five prayers or a memorization unit is finished.
 */
export interface Celebration { title: string; body: string; emoji?: string }

let show: ((c: Celebration) => void) | null = null;
export function celebrate(c: Celebration) { show?.(c); }

const COLORS = ['#f4c95d', '#e9a03b', '#ff7aa2', '#7c5cff', '#2fbf8f', '#5ab8ff', '#ffffff'];

export function CelebrationLayer() {
  const [c, setC] = useState<Celebration | null>(null);
  useEffect(() => { show = x => { setC(x); try { navigator.vibrate?.([30, 40, 30]); } catch { /* not supported */ } }; return () => { show = null; }; }, []);
  useEffect(() => {
    if (!c) return;
    const t = setTimeout(() => setC(null), 6500);
    return () => clearTimeout(t);
  }, [c]);
  if (!c) return null;
  const bits = Array.from({ length: 70 }, (_, i) => i);
  return (
    <div className="celebrate" role="alertdialog" aria-label={c.title} onClick={() => setC(null)}>
      <div className="confetti" aria-hidden="true">
        {bits.map(i => (
          <i key={i} style={{
            left: `${(i * 37) % 100}%`,
            background: COLORS[i % COLORS.length],
            animationDelay: `${(i % 14) * 0.09}s`,
            animationDuration: `${2.4 + (i % 7) * 0.35}s`,
            width: i % 3 ? 8 : 6, height: i % 3 ? 14 : 6, borderRadius: i % 3 ? 2 : 9,
            ['--drift' as string]: `${((i * 53) % 120) - 60}px`,
          }} />
        ))}
      </div>
      <div className="cel-card" onClick={e => e.stopPropagation()}>
        <div className="cel-badge" aria-hidden="true">{c.emoji ?? '✨'}</div>
        <h2>{c.title}</h2>
        <p>{c.body}</p>
        <button className="btn gold block lg" onClick={() => setC(null)}>الحمد لله</button>
      </div>
    </div>
  );
}
