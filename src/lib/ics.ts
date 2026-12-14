/*
 * Reminders through the phone's own calendar. A web app can't ring when it is closed,
 * but a calendar event with an alarm can, on iPhone and Android alike.
 */
export interface CalEvent { uid: string; title: string; body?: string; start: Date | { hhmm: string }; rrule?: string; minutes?: number }

const pad = (n: number) => String(n).padStart(2, '0');
const utc = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
const esc = (s: string) => s.replace(/[\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');

/** Floating local time for "every day at HH:MM", starting today (or next Friday for weekly Friday events). */
function floating(hhmm: string, friday: boolean, now = new Date()): string {
  const d = new Date(now);
  if (friday) d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  const [h, m] = hhmm.split(':').map(Number);
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h || 0)}${pad(m || 0)}00`;
}

export function buildICS(events: CalEvent[], now = new Date()): string {
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rafiq//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) {
    const weeklyFri = !!e.rrule?.includes('BYDAY=FR');
    const start = e.start instanceof Date ? utc(e.start) : floating(e.start.hhmm, weeklyFri, now);
    out.push('BEGIN:VEVENT', `UID:${e.uid}@rafiq`, `DTSTAMP:${utc(now)}`, `DTSTART:${start}`, `DURATION:PT${e.minutes ?? 10}M`, `SUMMARY:${esc(e.title)}`);
    if (e.body) out.push(`DESCRIPTION:${esc(e.body)}`);
    if (e.rrule) out.push(`RRULE:${e.rrule}`);
    out.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  out.push('END:VCALENDAR');
  return out.join('\r\n');
}

export function downloadICS(name: string, text: string) {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/** Compass bearing from a place to the Kaaba, in degrees from north. */
export function qiblaBearing(lat: number, lng: number): number {
  const k = { lat: 21.4225 * Math.PI / 180, lng: 39.8262 * Math.PI / 180 };
  const p = { lat: lat * Math.PI / 180, lng: lng * Math.PI / 180 };
  const y = Math.sin(k.lng - p.lng);
  const x = Math.cos(p.lat) * Math.tan(k.lat) - Math.sin(p.lat) * Math.cos(k.lng - p.lng);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
