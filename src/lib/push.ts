// Reminders as real notifications, sent by the small rafiq-push service (see push/README.md),
// so they arrive at their time even when Rafiq is closed.
import type { PushKey, PushItem } from '../store';

/** The rafiq-push worker, set by the deploy workflow. Empty until it is deployed. */
export const PUSH_URL: string = (import.meta as any).env?.VITE_PUSH_URL || '';

export const PUSH_ITEMS: { key: PushKey; label: string; title: string; body: string; url: string; weekly?: boolean }[] = [
  { key: 'review', label: '«ها عملتي إيه النهارده؟»', title: 'رفيق 🤍', body: 'ها عملتي إيه النهارده؟ تعالي سجّلي صلاتك وأذكارك وورد القرآن.', url: 'review' },
  { key: 'kahf', label: 'سورة الكهف', title: 'النهارده الجمعة 🌿', body: 'متنسيش سورة الكهف، نور ما بين الجمعتين.', url: 'kahf', weekly: true },
  { key: 'hifz', label: 'مراجعة ورد الحفظ', title: 'ورد الحفظ 📖', body: 'بكره التسميع إن شاء الله. راجعي وردك النهارده عشان تبقي جاهزة.', url: 'hifz', weekly: true },
  { key: 'morning', label: 'أذكار الصباح', title: 'أذكار الصباح ☀️', body: 'ابدئي يومك بذكر الله.', url: 'adhkar-morning' },
  { key: 'evening', label: 'أذكار المساء', title: 'أذكار المساء 🌙', body: 'وقت أذكار المساء.', url: 'adhkar-evening' },
  { key: 'sleep', label: 'أذكار النوم', title: 'قبل ما تنامي 🌙', body: 'أذكار النوم وسورة الملك.', url: 'adhkar-sleep' },
  { key: 'wird', label: 'ورد القرآن', title: 'ورد القرآن 📖', body: 'وقت وردك من القرآن.', url: 'wird' },
];

export const DAY_NAMES = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];

export type PushState = 'unsupported' | 'need-install' | 'denied' | 'off' | 'on';

const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function pushSupport(): 'ok' | 'need-install' | 'unsupported' {
  if (!PUSH_URL) return 'unsupported';
  if (isIOS() && !isStandalone()) return 'need-install';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return isIOS() ? 'need-install' : 'unsupported';
  return 'ok';
}

async function reg() {
  return navigator.serviceWorker.ready;
}

export async function currentSub(): Promise<PushSubscription | null> {
  if (pushSupport() !== 'ok') return null;
  return (await reg()).pushManager.getSubscription();
}

const b64uToBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));

async function post(path: string, body: unknown) {
  const r = await fetch(PUSH_URL + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('push ' + path + ' ' + r.status);
  return r.json();
}

export function reminderList(items: Record<PushKey, PushItem>) {
  return PUSH_ITEMS.filter(p => items[p.key]?.on).map(p => ({
    id: p.key, time: items[p.key].time, days: p.weekly ? [items[p.key].day ?? 5] : [],
    title: p.title, body: p.body, url: p.url,
  }));
}

const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo'; } catch { return 'Africa/Cairo'; } };

/** Ask permission (must run from a tap), subscribe, and save the reminders. */
export async function turnOn(items: Record<PushKey, PushItem>): Promise<'on' | 'denied'> {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'denied';
  const r = await reg();
  let sub = await r.pushManager.getSubscription();
  if (!sub) {
    const { publicKey } = await (await fetch(PUSH_URL + '/key')).json();
    sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(publicKey) });
  }
  await save(items, sub);
  return 'on';
}

export async function save(items: Record<PushKey, PushItem>, sub?: PushSubscription | null) {
  sub = sub ?? await currentSub();
  if (!sub) return false;
  await post('/save', { sub: sub.toJSON(), tz: tz(), reminders: reminderList(items) });
  return true;
}

export async function turnOff() {
  const sub = await currentSub();
  if (!sub) return;
  await post('/remove', { sub: sub.toJSON() }).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}

export async function sendTest() {
  const sub = await currentSub();
  if (!sub) throw new Error('no subscription');
  return post('/test', { sub: sub.toJSON() });
}
