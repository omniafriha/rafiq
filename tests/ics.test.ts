import { describe, expect, it } from 'vitest';
import { buildICS, qiblaBearing } from '../src/lib/ics';

describe('calendar reminders', () => {
  it('writes a daily event with an alarm', () => {
    const t = buildICS([{ uid: 'm', title: 'أذكار الصباح', start: { hhmm: '07:00' }, rrule: 'FREQ=DAILY' }], new Date(2026, 11, 15, 1));
    expect(t).toContain('DTSTART:20261215T070000');
    expect(t).toContain('RRULE:FREQ=DAILY');
    expect(t).toContain('BEGIN:VALARM');
  });
  it('starts Friday events on a Friday', () => {
    const t = buildICS([{ uid: 'k', title: 'الكهف', start: { hhmm: '10:00' }, rrule: 'FREQ=WEEKLY;BYDAY=FR' }], new Date(2026, 11, 15, 1));
    expect(t).toContain('DTSTART:20261218T100000');
  });
});

describe('qibla', () => {
  it('points south-east from Cairo', () => {
    const b = qiblaBearing(30.0444, 31.2357);
    expect(b).toBeGreaterThan(134);
    expect(b).toBeLessThan(138);
  });
});
