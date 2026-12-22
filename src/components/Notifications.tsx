import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { toast } from '../hooks';
import { actions, getState, useStore } from '../store';
import { DAY_NAMES, PUSH_ITEMS, PUSH_URL, pushSupport, save, sendTest, turnOff, turnOn } from '../lib/push';

/** Settings card: turn real notifications on, and pick which reminders and when. */
export function Notifications() {
  const push = useStore(s => s.settings.push);
  const support = pushSupport();
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(() => typeof Notification !== 'undefined' && Notification.permission === 'denied');
  const first = useRef(true);

  // Every change to the list is sent to the server (after a short pause, so typing a time sends once).
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!push.on || support !== 'ok') return;
    const t = setTimeout(() => { save(push.items).catch(() => toast('مقدرناش نحفظ المواعيد. اتأكدي من النت.')); }, 800);
    return () => clearTimeout(t);
  }, [push.items, push.on, support]);

  const enable = async () => {
    setBusy(true);
    try {
      const r = await turnOn(push.items);
      if (r === 'denied') { setDenied(true); toast('الإشعارات مقفولة من الموبايل'); return; }
      actions.setPushOn(true); toast('الإشعارات اشتغلت ✓');
    } catch { toast('حصلت مشكلة. اتأكدي من النت وجرّبي تاني.'); }
    finally { setBusy(false); }
  };
  const disable = async () => { setBusy(true); await turnOff(); actions.setPushOn(false); setBusy(false); toast('الإشعارات اتقفلت'); };
  const test = async () => { try { await sendTest(); toast('بعتنا إشعار تجربة، هيوصلك حالًا'); } catch { toast('مقدرناش نبعت. اتأكدي من النت.'); } };

  return (
    <section className="card">
      <h2 style={{ marginBottom: 10 }}>الإشعارات</h2>
      {support === 'unsupported' && <p className="muted small">{PUSH_URL ? 'الجهاز ده مش بيدعم الإشعارات.' : 'الإشعارات لسه بتتجهّز. اختاري مواعيدك من دلوقتي وهتشتغل أول ما تجهز.'}</p>}
      {support === 'need-install' && <p className="small">عشان الإشعارات تشتغل على الآيفون: افتحي رفيق من الأيقونة اللي على الشاشة الرئيسية (مش من Safari)، وارجعي للصفحة دي.</p>}
      {support === 'ok' && (denied ? (
        <p className="small">الإشعارات مقفولة لرفيق. افتحي <b>Settings</b> في الموبايل ← <b>Notifications</b> ← <b>رفيق</b> وشغّلي <b>Allow Notifications</b>، وارجعي اضغطي الزرار تاني.</p>
      ) : null)}
      {support === 'ok' && (!push.on
        ? <button className="btn primary block" disabled={busy} onClick={enable}><Icon name="bell" />شغّلي الإشعارات</button>
        : <div className="row"><button className="btn grow" onClick={test}>جرّبي إشعار دلوقتي</button><button className="btn" disabled={busy} onClick={disable}>اقفليها</button></div>)}

      <div className="stack" style={{ marginTop: 12, opacity: support === 'ok' && push.on ? 1 : .6 }}>
        {PUSH_ITEMS.map(p => {
          const it = push.items[p.key];
          return (
            <div key={p.key} className="push-row">
              <div className="row between">
                <span>{p.label}</span>
                <button className={'toggle' + (it.on ? ' on' : '')} role="switch" aria-checked={it.on} aria-label={p.label} onClick={() => actions.setPushItem(p.key, { on: !it.on })} />
              </div>
              {it.on && (
                <div className="row" style={{ gap: 8, marginTop: 6 }}>
                  {p.weekly && (
                    <select aria-label={'يوم ' + p.label} value={it.day ?? 5} onChange={e => actions.setPushItem(p.key, { day: +e.target.value })}>
                      {DAY_NAMES.map((d, i) => <option key={i} value={i}>كل {d}</option>)}
                    </select>
                  )}
                  {!p.weekly && <span className="muted small grow">كل يوم</span>}
                  <input type="time" aria-label={'ميعاد ' + p.label} style={{ width: 130 }} value={it.time}
                    onChange={e => { const time = e.target.value || it.time; actions.setPushItem(p.key, { time }); if (p.key === 'review') actions.settings({ reviewTime: time }); }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>كل موبايل ليه مواعيده لوحده. الإشعار بيوصل في ميعاده حتى لو رفيق مقفول، وممكن يتأخر دقايق قليلة.</p>
    </section>
  );
}

/** Once per app start: send the reminders again, so the server has a fresh subscription and time zone. */
export function usePushRefresh() {
  useEffect(() => {
    const { on, items } = getState().settings.push;
    if (on && pushSupport() === 'ok') save(items).catch(() => {});
  }, []);
}
