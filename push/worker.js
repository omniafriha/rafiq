// Rafiq reminders: stores each phone's push subscription with its reminder times, and sends them on time.
import { makeVapidKeys, sendPush } from './webpush.js';
import { due } from './schedule.js';

const SUBJECT = 'https://omniafriha.github.io/rafiq/';
const ORIGINS = ['https://omniafriha.github.io', 'http://localhost:5173', 'http://localhost:8767'];

async function vapid(env) {
  let v = await env.KV.get('vapid', 'json');
  if (!v) { v = await makeVapidKeys(); await env.KV.put('vapid', JSON.stringify(v)); }
  return v;
}

async function idOf(endpoint) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)));
  return 'sub:' + [...h.slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const okSub = s => s && typeof s.endpoint === 'string' && /^https:\/\//.test(s.endpoint) && s.keys && typeof s.keys.p256dh === 'string' && typeof s.keys.auth === 'string';
const clean = list => (Array.isArray(list) ? list : []).slice(0, 20).map(r => ({
  id: String(r.id).slice(0, 40), time: String(r.time).slice(0, 5),
  days: Array.isArray(r.days) ? r.days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6) : [],
  title: String(r.title || 'رفيق').slice(0, 80), body: String(r.body || '').slice(0, 300), url: String(r.url || '').slice(0, 40),
}));

async function deliver(env, key, rec, payload) {
  const status = await sendPush(rec.sub, payload, await vapid(env), SUBJECT);
  if (status === 404 || status === 410) await env.KV.delete(key); // the phone unsubscribed or the app was removed
  return status;
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const path = new URL(req.url).pathname;
    try {
      if (req.method === 'GET' && path === '/key') return json({ publicKey: (await vapid(env)).publicKey });
      if (req.method !== 'POST') return json({ ok: true, name: 'rafiq-push' });
      const b = await req.json();
      if (!okSub(b.sub)) return json({ error: 'bad subscription' }, 400);
      const key = await idOf(b.sub.endpoint);
      if (path === '/save') {
        const old = await env.KV.get(key, 'json');
        await env.KV.put(key, JSON.stringify({ sub: { endpoint: b.sub.endpoint, keys: { p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth } }, tz: String(b.tz || 'Africa/Cairo').slice(0, 60), reminders: clean(b.reminders), sent: old?.sent || {} }));
        return json({ ok: true });
      }
      if (path === '/remove') { await env.KV.delete(key); return json({ ok: true }); }
      if (path === '/test') {
        const rec = await env.KV.get(key, 'json');
        if (!rec) return json({ error: 'not saved' }, 404);
        const status = await deliver(env, key, rec, { title: 'رفيق 🤍', body: 'الإشعارات شغّالة. هنفكّرك في مواعيدك إن شاء الله.', url: 'home' });
        return json({ ok: status < 300, status });
      }
      return json({ error: 'not found' }, 404);
    } catch (e) { return json({ error: String(e && e.message || e) }, 500); }
  },

  async scheduled(_event, env) {
    const now = new Date();
    let cursor;
    do {
      const page = await env.KV.list({ prefix: 'sub:', cursor });
      for (const { name } of page.keys) {
        const rec = await env.KV.get(name, 'json');
        if (!rec) continue;
        const list = due(rec, now);
        if (!list.length) continue;
        rec.sent = rec.sent || {};
        let gone = false;
        for (const { r, day } of list) {
          const status = await deliver(env, name, rec, { title: r.title, body: r.body, url: r.url, tag: r.id }).catch(() => 0);
          if (status === 404 || status === 410) { gone = true; break; }
          if (status && status < 300) rec.sent[r.id] = day;
        }
        if (!gone) await env.KV.put(name, JSON.stringify(rec));
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  },
};
