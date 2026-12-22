import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import nodeCrypto from 'node:crypto';
// @ts-ignore plain JS worker modules
import { encrypt, b64u } from '../push/webpush.js';
// @ts-ignore
import { due, localNow } from '../push/schedule.js';
import { reminderList } from '../src/lib/push';
import { defaultState } from '../src/store';

const ece = createRequire(import.meta.url)('http_ece');

describe('push', () => {
  it('encrypts so a phone can decrypt it (checked with an independent library)', async () => {
    const ua = nodeCrypto.createECDH('prime256v1'); ua.generateKeys();
    const auth = nodeCrypto.randomBytes(16);
    const msg = JSON.stringify({ title: 'رفيق 🤍', body: 'ها عملتي إيه النهارده؟' });
    const body = await encrypt(msg, { p256dh: b64u.enc(ua.getPublicKey()), auth: b64u.enc(auth) });
    expect(ece.decrypt(Buffer.from(body), { version: 'aes128gcm', privateKey: ua, authSecret: auth }).toString('utf8')).toBe(msg);
  });

  it('sends each reminder once, on its day, close to its time (Cairo)', () => {
    const sub = { tz: 'Africa/Cairo', sent: {} as Record<string, string>, reminders: reminderList(defaultState().settings.push.items) };
    const ids = (iso: string) => due(sub, new Date(iso)).map((x: any) => x.r.id);
    expect(localNow(new Date('2026-12-25T20:02:00Z'), 'Africa/Cairo')).toEqual({ day: '2026-12-25', wd: 5, min: 1322 });
    expect(ids('2026-12-25T19:58:00Z')).toEqual([]);          // Friday 21:58
    expect(ids('2026-12-25T20:02:00Z')).toEqual(['review']);  // 22:02
    expect(ids('2026-12-25T21:00:00Z')).toEqual([]);          // 23:00: too late, skip
    expect(ids('2026-12-25T08:03:00Z')).toEqual(['kahf']);    // Friday 10:03
    expect(ids('2026-12-24T08:03:00Z')).toEqual([]);          // Thursday
    expect(ids('2026-12-23T18:01:00Z')).toEqual(['hifz']);    // Wednesday 20:01
    sub.sent.review = '2026-12-25';
    expect(ids('2026-12-25T20:07:00Z')).toEqual([]);
  });

  it('sends only the reminders that are on', () => {
    const items = defaultState().settings.push.items;
    expect(reminderList(items).map(r => r.id)).toEqual(['review', 'kahf', 'hifz']);
    expect(reminderList({ ...items, kahf: { ...items.kahf, on: false }, morning: { on: true, time: '06:30' } }).map(r => [r.id, r.time, r.days])).toEqual([['review', '22:00', []], ['hifz', '20:00', [3]], ['morning', '06:30', []]]);
  });
});
