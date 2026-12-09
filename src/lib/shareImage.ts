// Draws a real 1080x1920 (9:16) PNG story image on a canvas. Quran text is drawn exactly as stored, never cut.
import type { ThemeKey } from '../store';

export interface ShareContent {
  main: string;            // the verse / hadith / reflection itself
  quran?: boolean;         // draw main in the mushaf font
  label?: string;          // small line above the main text, e.g. "سورة البقرة ٢٥٥"
  sub?: string;            // short verified explanation (may be shortened with …)
  subLabel?: string;       // e.g. "التفسير الميسر"
  source: string;          // attribution line, always drawn
}

const W = 1080, H = 1920, PAD = 96;

function themeColors(theme: ThemeKey, mode: 'light' | 'dark') {
  const el = document.createElement('div');
  el.dataset.theme = theme; el.dataset.mode = mode;
  el.style.display = 'none';
  document.body.appendChild(el);
  const cs = getComputedStyle(el);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  const c = { a: v('--hero1'), b: v('--hero2'), ink: v('--hero-ink'), gold: v('--accent2') };
  el.remove();
  return c;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > width && line) { lines.push(line); line = w; } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

function shorten(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf('،'), cut.lastIndexOf('.'), cut.lastIndexOf(' '));
  return cut.slice(0, end > max * 0.6 ? end : max).trim() + ' …';
}

export async function renderStory(c: ShareContent, theme: ThemeKey, mode: 'light' | 'dark'): Promise<Blob> {
  const mainFont = c.quran ? '"KFGQPC HAFS", "Amiri Quran", serif' : '"IBM Plex Sans Arabic", system-ui, sans-serif';
  const ui = '"IBM Plex Sans Arabic", system-ui, sans-serif';
  try {
    await Promise.all([document.fonts.load(`60px ${mainFont}`, c.main), document.fonts.load(`600 40px ${ui}`, 'رفيق'), document.fonts.load(`40px ${ui}`, 'رفيق')]);
  } catch { /* draw with fallback fonts */ }
  const col = themeColors(theme, mode);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

  // background
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, col.a); g.addColorStop(1, col.b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.2, H * 0.12, 0, W * 0.2, H * 0.12, 700);
  glow.addColorStop(0, 'rgba(255,255,255,.18)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = col.gold; ctx.globalAlpha = .6;
  for (const [x, y, r] of [[160, 260, 4], [900, 200, 3], [820, 1700, 4], [240, 1600, 3], [980, 900, 2.5], [90, 1100, 2.5]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;

  // frame
  ctx.strokeStyle = col.gold; ctx.globalAlpha = .55; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(56, 56, W - 112, H - 112, 48); ctx.stroke(); ctx.globalAlpha = 1;

  ctx.fillStyle = col.ink;
  // label
  let y = 250;
  if (c.label) { ctx.font = `600 44px ${ui}`; ctx.globalAlpha = .85; ctx.fillText(c.label, W / 2, y); ctx.globalAlpha = 1; y += 70; }

  // main text: shrink until it fits the space
  const subText = c.sub ? shorten(c.sub, 420) : '';
  const maxMainH = subText ? 880 : 1180;
  let size = c.quran ? 70 : 60, lines: string[] = [], lh = 0;
  for (; size >= 30; size -= 2) {
    ctx.font = `${size}px ${mainFont}`;
    lines = wrap(ctx, c.main, W - PAD * 2 - 40);
    lh = size * (c.quran ? 1.95 : 1.7);
    if (lines.length * lh <= maxMainH) break;
  }
  const blockH = lines.length * lh;
  const mainTop = y + 40 + Math.max(0, (maxMainH - blockH) / 2);
  ctx.font = `${size}px ${mainFont}`;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, mainTop + lh * (i + .5)));
  y = mainTop + blockH + 50;

  if (subText) {
    ctx.strokeStyle = col.gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W / 2 - 90, y); ctx.lineTo(W / 2 + 90, y); ctx.stroke();
    y += 60;
    if (c.subLabel) { ctx.font = `600 36px ${ui}`; ctx.fillStyle = col.gold; ctx.fillText(c.subLabel, W / 2, y); ctx.fillStyle = col.ink; y += 60; }
    ctx.font = `38px ${ui}`; ctx.globalAlpha = .92;
    const sl = wrap(ctx, subText, W - PAD * 2 - 40).slice(0, 9);
    sl.forEach((l, i) => ctx.fillText(l, W / 2, y + 62 * i));
    ctx.globalAlpha = 1;
  }

  // source + branding (always drawn)
  ctx.font = `32px ${ui}`; ctx.globalAlpha = .85;
  wrap(ctx, c.source, W - PAD * 2 - 40).slice(0, 3).forEach((l, i, arr) => ctx.fillText(l, W / 2, H - 230 - (arr.length - 1 - i) * 44));
  ctx.globalAlpha = 1;
  ctx.font = `700 46px ${ui}`; ctx.fillStyle = col.gold; ctx.fillText('رفيق', W / 2, H - 140);

  return await new Promise<Blob>((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('png'))), 'image/png'));
}
