// All "day" logic in Rafiq follows Egypt's clock (Africa/Cairo), whatever the phone's timezone is.
export const TZ = 'Africa/Cairo';

export type DayKey = string; // "YYYY-MM-DD" in Cairo time

const partsFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

export function dayKey(d: Date = new Date()): DayKey {
  return partsFmt.format(d); // en-CA gives YYYY-MM-DD
}

export function parseKey(k: DayKey): { y: number; m: number; d: number } {
  const [y, m, d] = k.split('-').map(Number);
  return { y, m, d };
}

/** Pure calendar arithmetic on day keys (no timezone involved). */
export function addDays(k: DayKey, n: number): DayKey {
  const { y, m, d } = parseKey(k);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

export function diffDays(a: DayKey, b: DayKey): number {
  const pa = parseKey(a), pb = parseKey(b);
  return Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 86400000);
}

export function rangeKeys(from: DayKey, to: DayKey): DayKey[] {
  const out: DayKey[] = [];
  for (let k = from; diffDays(k, to) >= 0; k = addDays(k, 1)) out.push(k);
  return out;
}

/** 0 = Sunday ... 6 = Saturday */
export function weekday(k: DayKey): number {
  const { y, m, d } = parseKey(k);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Date object for noon of a Cairo day, safe to pass to formatters with timeZone: Cairo. */
export function keyToNoon(k: DayKey): Date {
  const { y, m, d } = parseKey(k);
  return new Date(Date.UTC(y, m - 1, d, 10)); // 10:00 UTC = 12:00/13:00 Cairo
}

export function gregorianLabel(k: DayKey): string {
  return new Intl.DateTimeFormat('ar-EG', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(keyToNoon(k));
}

export function shortLabel(k: DayKey): string {
  return new Intl.DateTimeFormat('ar-EG', { timeZone: TZ, day: 'numeric', month: 'short' }).format(keyToNoon(k));
}

/**
 * Hijri date using the Umm al-Qura calendar, shifted by the user's offset.
 * Egypt's Dar al-Ifta announces months by moon sighting, so it can differ by a day: the offset fixes that.
 */
/** Day and month only, e.g. "٦ رجب". */
export function hijriShort(k: DayKey, offset = 0): string {
  const d = keyToNoon(addDays(k, offset));
  try { return new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { timeZone: TZ, day: 'numeric', month: 'long' }).format(d); }
  catch { return new Intl.DateTimeFormat('ar-EG-u-ca-islamic', { timeZone: TZ, day: 'numeric', month: 'long' }).format(d); }
}

export function hijriLabel(k: DayKey, offset = 0): string {
  const d = keyToNoon(addDays(k, offset));
  try {
    return new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  } catch {
    return new Intl.DateTimeFormat('ar-EG-u-ca-islamic', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  }
}

export function timeLabel(d: Date): string {
  return new Intl.DateTimeFormat('ar-EG', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(d);
}

export function startOfPeriod(k: DayKey, period: Period): DayKey {
  const { y, m } = parseKey(k);
  const pad = (n: number) => String(n).padStart(2, '0');
  switch (period) {
    case 'day': return k;
    case 'week': return addDays(k, -((weekday(k) + 1) % 7)); // week starts Saturday (Egypt)
    case 'month': return `${y}-${pad(m)}-01`;
    case 'quarter': return `${y}-${pad(Math.floor((m - 1) / 3) * 3 + 1)}-01`;
    case 'year': return `${y}-01-01`;
  }
}

export type Period = 'day' | 'week' | 'month' | 'quarter' | 'year';
export const PERIOD_LABEL: Record<Period, string> = { day: 'اليوم', week: 'الأسبوع', month: 'الشهر', quarter: '3 شهور', year: 'السنة' };

export function arNum(n: number): string {
  return new Intl.NumberFormat('ar-EG').format(n);
}

/** "HH:MM" (24h) on the Cairo clock, for comparing against reminder times. */
export function cairoHHMM(d: Date = new Date()): string {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d);
  return `${p.find(x => x.type === 'hour')!.value}:${p.find(x => x.type === 'minute')!.value}`;
}
