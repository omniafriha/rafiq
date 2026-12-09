import { useEffect, useMemo, useState } from 'react';
import { dayKey, diffDays } from './lib/date';
import { computeReading, currentStreak, longestStreak } from './lib/reading';
import { useStore } from './store';

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    const vis = () => setNow(new Date()); // refresh right away when the app comes back to the screen
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [ms]);
  return now;
}

export function useToday() {
  const now = useNow(30000);
  return dayKey(now);
}

export function useReading() {
  const today = useToday();
  const entries = useStore(s => s.reading);
  const goals = useStore(s => s.settings.goals);
  const carry = useStore(s => s.settings.carryForward);
  const start = useStore(s => s.startDate);
  return useMemo(() => {
    const days = computeReading(entries, goals, carry, start, today);
    const t = days[days.length - 1];
    const lastRead = [...days].reverse().find(d => d.actual > 0);
    const totalPages = days.reduce((s, d) => s + d.actual, 0);
    const prevBalance = days.length > 1 ? days[days.length - 2].balanceAfter : 0;
    return {
      today, days, todayInfo: t,
      prevBalance,
      streak: currentStreak(days, today),
      longest: longestStreak(days),
      readStreak: currentStreak(days, today, d => d.actual > 0),
      daysSinceLast: lastRead ? diffDays(lastRead.date, today) : null,
      totalPages,
    };
  }, [entries, goals, carry, start, today]);
}

let toastFn: ((m: string) => void) | null = null;
export function registerToast(fn: (m: string) => void) { toastFn = fn; }
export function toast(m: string) { toastFn?.(m); }
