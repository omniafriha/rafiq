import { describe, expect, it } from 'vitest';
import { currentWird } from '../src/lib/wird';

describe('currentWird', () => {
  it('takes size pages from the khatma position', () => {
    expect(currentWird(277, 3)).toMatchObject({ from: 277, to: 279, pages: 3, prev: 92, left: 110 });
  });
  it('stops at the last page', () => {
    expect(currentWird(603, 5)).toMatchObject({ from: 603, to: 604, pages: 2, left: 1 });
  });
  it('counts progress from where the khatma started', () => {
    expect(currentWird(1, 2).progress).toBe(0);
    expect(currentWird(302, 2, 1).progress).toBeCloseTo(301 / 604);
  });
});
