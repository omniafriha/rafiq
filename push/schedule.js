// Which reminders are due now, for one subscriber. Pure, so it can be tested.

/** Local date ("YYYY-MM-DD"), weekday (0 = Sunday) and minutes since midnight in `tz`. */
export function localNow(date, tz) {
  let p;
  try { p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date).map(x => [x.type, x.value])); }
  catch { return localNow(date, 'Africa/Cairo'); }
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { day: `${p.year}-${p.month}-${p.day}`, wd, min: (+p.hour % 24) * 60 + +p.minute };
}

const WINDOW = 45; // minutes: a reminder is still sent if the clock run is late, but not hours later.

/** Reminders to send now: on today's weekday, time passed less than WINDOW minutes ago, not sent today. */
export function due(sub, date) {
  const now = localNow(date, sub.tz);
  return (sub.reminders || []).filter(r => {
    if (!r || !/^\d\d:\d\d$/.test(r.time)) return false;
    if (Array.isArray(r.days) && r.days.length && !r.days.includes(now.wd)) return false;
    const [h, m] = r.time.split(':').map(Number), at = h * 60 + m;
    const late = now.min - at;
    return late >= 0 && late < WINDOW && (sub.sent || {})[r.id] !== now.day;
  }).map(r => ({ r, day: now.day }));
}
