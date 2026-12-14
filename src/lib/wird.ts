import { TOTAL_PAGES } from './quran';

export interface Wird { from: number; to: number; pages: number; prev: number; left: number; progress: number }

/** The current wird is `size` pages starting where the khatma stopped. */
export function currentWird(pos: number, size: number, khatmaFrom = 1): Wird {
  const n = Math.max(1, Math.round(size));
  const from = Math.min(TOTAL_PAGES, Math.max(1, pos));
  const to = Math.min(TOTAL_PAGES, from + n - 1);
  const span = TOTAL_PAGES - khatmaFrom + 1;
  const doneP = Math.max(0, from - khatmaFrom);
  return {
    from, to, pages: to - from + 1,
    prev: Math.ceil(doneP / n),
    left: Math.ceil((TOTAL_PAGES - from + 1) / n),
    progress: span > 0 ? doneP / span : 0,
  };
}
