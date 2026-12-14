import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Toggle } from '../components/ui';
import { toast } from '../hooks';
import { actions, DASH_CARDS, DashCard, defaultState, Mode, replaceState, ThemeKey, useStore } from '../store';
import { arNum, dayKey, hijriLabel } from '../lib/date';
import { CITIES, METHODS, MethodKey, PRAYERS, PRAYER_NAME } from '../lib/prayer';
import { goalOn } from '../lib/reading';
import { QURAN_SOURCE, SURAHS } from '../lib/quran';
import { ADHKAR_SOURCE } from '../data/adhkar';
import { TAJWEED_SOURCE } from '../lib/tajweed';
import { AUDIO_SOURCE } from '../lib/hifz';

export const THEMES: { key: ThemeKey; name: string; sw: string }[] = [
  { key: 'royal', name: 'ملكي', sw: 'linear-gradient(135deg,#06392c,#0f6b52 60%,#d9a93f)' },
  { key: 'galaxy', name: 'جالاكسي', sw: 'linear-gradient(135deg,#3a2f6e,#5b3fa6 60%,#c9a24b)' },
  { key: 'pink', name: 'وردي', sw: 'linear-gradient(135deg,#fbe6ea,#e9a3b6 60%,#d97f9c)' },
  { key: 'nature', name: 'طبيعة', sw: 'linear-gradient(135deg,#f5f3ea,#a9bf9d 55%,#5f8a5b)' },
  { key: 'classic', name: 'كلاسيك', sw: 'linear-gradient(135deg,#faf6ee,#e8d8b4 55%,#a8823a)' },
  { key: 'midnight', name: 'منتصف الليل', sw: 'linear-gradient(135deg,#0a1022,#223563 60%,#d8b25a)' },
  { key: 'sky', name: 'سما', sw: 'linear-gradient(135deg,#e7e8f9,#a9b4f0 55%,#b9a4e6)' },
];

export function ThemePicker() {
  const theme = useStore(s => s.settings.theme);
  const mode = useStore(s => s.settings.mode);
  return (
    <div className="stack">
      <div className="themes">
        {THEMES.map(t => (
          <button key={t.key} className={'theme-sw' + (theme === t.key ? ' on' : '')} onClick={() => actions.settings({ theme: t.key })} aria-pressed={theme === t.key}>
            <i style={{ background: t.sw }} />{t.name}
          </button>
        ))}
      </div>
      <div className="seg">
        {([['auto', 'زي الموبايل'], ['light', 'فاتح'], ['dark', 'غامق']] as [Mode, string][]).map(([k, l]) => (
          <button key={k} className={'chip' + (mode === k ? ' on' : '')} onClick={() => actions.settings({ mode: k })}>{l}</button>
        ))}
      </div>
    </div>
  );
}

/** Where the reading wird starts: any surah or any page, not only the beginning of the mushaf. */
export function StartPicker({ onPicked }: { onPicked?: (page: number) => void }) {
  const lastPage = useStore(s => s.lastPage);
  const [pg, setPg] = useState(String(lastPage));
  const set = (p: number, label: string) => { const v = Math.min(604, Math.max(1, p)); actions.setKhatmaPos(v); setPg(String(v)); toast(`الورد هيبدأ من ${label}`); onPicked?.(v); };
  return (
    <div className="stack">
      <div className="lbl">أبدأ الورد منين؟</div>
      <p className="muted small">مش لازم من أول المصحف. اختاري سورة أو اكتبي رقم الصفحة. دلوقتي الورد واقف عند صفحة {arNum(lastPage)}.</p>
      <div className="field">
        <label htmlFor="start-surah">من سورة</label>
        <select id="start-surah" value="" onChange={e => { const s = SURAHS[+e.target.value - 1]; if (s) set(s.page, 'سورة ' + s.name); }}>
          <option value="">اختاري سورة…</option>
          {SURAHS.map(s => <option key={s.n} value={s.n}>{arNum(s.n)}. سورة {s.name} (صفحة {arNum(s.page)})</option>)}
        </select>
      </div>
      <div className="row">
        <div className="field grow">
          <label htmlFor="start-page">أو من صفحة</label>
          <input id="start-page" type="number" inputMode="numeric" min={1} max={604} value={pg} onChange={e => setPg(e.target.value)} />
        </div>
        <button className="btn primary" style={{ alignSelf: 'end' }} onClick={() => set(+pg || 1, 'صفحة ' + arNum(Math.min(604, Math.max(1, +pg || 1))))}>تمام</button>
      </div>
    </div>
  );
}

export function GoalPicker() {
  const goals = useStore(s => s.settings.goals);
  const carry = useStore(s => s.settings.carryForward);
  const today = dayKey();
  const g = goalOn(goals, today);
  return (
    <div className="stack">
      <div className="lbl">هدفي اليومي</div>
      <div className="row">
        <button className="icon-btn" onClick={() => actions.setGoal(Math.max(1, g - 1))} aria-label="أقل"><Icon name="minus" /></button>
        <b style={{ fontSize: 22, minWidth: 90, textAlign: 'center' }}>{arNum(g)} {g === 1 ? 'صفحة' : g <= 10 ? 'صفحات' : 'صفحة'}</b>
        <button className="icon-btn" onClick={() => actions.setGoal(Math.min(40, g + 1))} aria-label="أكتر"><Icon name="plus" /></button>
      </div>
      <p className="muted small">تغيير الهدف بيبدأ من النهارده، والأيام اللي فاتت بتفضل بهدفها القديم.</p>
      <Toggle on={carry} onChange={v => actions.settings({ carryForward: v })} label="رصيد القراءة الزيادة (مرن)"
        hint={carry ? 'لو قريتي أكتر من الهدف، الزيادة تغطي أيام جاية. القراءة الفعلية بتتحسب لوحدها.' : 'هدف ثابت: كل يوم محتاج قراءته الخاصة.'} />
    </div>
  );
}

export function LocationPicker() {
  const ps = useStore(s => s.settings.prayer);
  const [busy, setBusy] = useState(false);
  const locate = () => {
    if (!navigator.geolocation) { toast('الموبايل مش بيدعم تحديد المكان'); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      p => { setBusy(false); actions.settings({ prayer: { ...ps, lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4), city: 'موقعي الحالي' } }); toast('اتحدد مكانك ✓'); },
      () => { setBusy(false); toast('ماقدرناش نحدد المكان. اختاري مدينتك من القائمة.'); },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600000 },
    );
  };
  return (
    <div className="stack">
      <div className="field">
        <label htmlFor="city">المدينة</label>
        <select id="city" value={CITIES.some(c => c.name === ps.city) ? ps.city : ''} onChange={e => { const c = CITIES.find(x => x.name === e.target.value); if (c) actions.settings({ prayer: { ...ps, ...c, city: c.name } }); }}>
          {!CITIES.some(c => c.name === ps.city) && <option value="">{ps.city}</option>}
          {CITIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
        </select>
      </div>
      <button className="btn soft" onClick={locate} disabled={busy}><Icon name="pin" />{busy ? 'بنحدد…' : 'استخدمي مكاني الحالي'}</button>
      <div className="field">
        <label htmlFor="method">طريقة حساب المواقيت</label>
        <select id="method" value={ps.method} onChange={e => actions.settings({ prayer: { ...ps, method: e.target.value as MethodKey } })}>
          {Object.entries(METHODS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="asr">حساب العصر</label>
        <select id="asr" value={ps.asr} onChange={e => actions.settings({ prayer: { ...ps, asr: e.target.value as 'shafi' | 'hanafi' } })}>
          <option value="shafi">الجمهور (شافعي، مالكي، حنبلي)</option>
          <option value="hanafi">الحنفي</option>
        </select>
      </div>
    </div>
  );
}

export function Settings({ onClose }: { onClose: () => void }) {
  const s = useStore(st => st.settings);
  const ps = s.prayer;
  const today = dayKey();
  const move = (c: DashCard, d: -1 | 1) => {
    const o = [...s.dashboard.order]; const i = o.indexOf(c); const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    actions.settings({ dashboard: { ...s.dashboard, order: o } });
  };
  const hide = (c: DashCard) => actions.settings({ dashboard: { ...s.dashboard, hidden: s.dashboard.hidden.includes(c) ? s.dashboard.hidden.filter(x => x !== c) : [...s.dashboard.hidden, c] } });
  return (
    <div className="stack" style={{ gap: 14 }}>
      <section className="card"><h2 style={{ marginBottom: 10 }}>الشكل</h2><ThemePicker /></section>
      <section className="card"><h2 style={{ marginBottom: 10 }}>ورد القرآن</h2><GoalPicker /><div style={{ marginTop: 14 }}><StartPicker /></div></section>
      <section className="card"><h2 style={{ marginBottom: 10 }}>مواقيت الصلاة</h2><LocationPicker />
        <details style={{ marginTop: 12 }}>
          <summary className="lbl">تعديل يدوي بالدقايق</summary>
          <div className="stack" style={{ marginTop: 8 }}>
            {PRAYERS.map(p => (
              <label key={p} className="row between">{PRAYER_NAME[p]}
                <input type="number" inputMode="numeric" style={{ width: 90 }} value={ps.adjust[p] ?? 0} onChange={e => actions.settings({ prayer: { ...ps, adjust: { ...ps.adjust, [p]: +e.target.value || 0 } } })} />
              </label>
            ))}
          </div>
        </details>
      </section>
      <section className="card">
        <h2 style={{ marginBottom: 10 }}>التاريخ الهجري</h2>
        <p className="small">النهارده: <b>{hijriLabel(today, s.hijriOffset)}</b></p>
        <p className="muted small">دار الإفتاء بتعلن بداية الشهور بالرؤية، فممكن يفرق يوم عن الحساب. عدّلي هنا لو محتاجة.</p>
        <div className="seg" style={{ marginTop: 8 }}>
          {[-2, -1, 0, 1, 2].map(n => <button key={n} className={'chip' + (s.hijriOffset === n ? ' on' : '')} onClick={() => actions.settings({ hijriOffset: n })}>{n > 0 ? '+' + arNum(n) : n < 0 ? '-' + arNum(-n) : 'بدون'}</button>)}
        </div>
      </section>
      <section className="card">
        <h2 style={{ marginBottom: 10 }}>ترتيب الرئيسية</h2>
        <div className="list">
          {s.dashboard.order.map(c => (
            <div className="li" key={c}>
              <span className="grow" style={{ opacity: s.dashboard.hidden.includes(c) ? .45 : 1 }}>{DASH_CARDS[c]}</span>
              <button className="icon-btn" onClick={() => move(c, -1)} aria-label="لفوق"><Icon name="up" /></button>
              <button className="icon-btn" onClick={() => move(c, 1)} aria-label="لتحت"><Icon name="down" /></button>
              <button className="icon-btn" onClick={() => hide(c)} aria-label={s.dashboard.hidden.includes(c) ? 'إظهار' : 'إخفاء'}><Icon name={s.dashboard.hidden.includes(c) ? 'eyeoff' : 'eye'} /></button>
            </div>
          ))}
        </div>
      </section>
      <section className="card">
        <h2 style={{ marginBottom: 10 }}>التنبيهات</h2>
        <p className="muted small">تنبيهات الصلاة والأذكار محتاجة سيرفر صغير بيبعتها في وقتها حتى لو التطبيق مقفول. ده المرحلة الجاية. اختياراتك هنا بتتحفظ من دلوقتي.</p>
        <div className="stack" style={{ marginTop: 10 }}>
          <label className="row between">أذكار الصباح<input type="time" style={{ width: 130 }} value={s.reminders.morning} onChange={e => actions.settings({ reminders: { ...s.reminders, morning: e.target.value } })} /></label>
          <label className="row between">أذكار النوم<input type="time" style={{ width: 130 }} value={s.reminders.sleep} onChange={e => actions.settings({ reminders: { ...s.reminders, sleep: e.target.value } })} /></label>
          <label className="row between">مراجعة اليوم («عملت إيه النهارده؟»)<input type="time" style={{ width: 130 }} value={s.reviewTime} onChange={e => actions.settings({ reviewTime: e.target.value || '22:00' })} /></label>
          <label className="row between">قبل الصلاة بـ (دقيقة)<input type="number" style={{ width: 90 }} value={s.reminders.beforePrayerMin} onChange={e => actions.settings({ reminders: { ...s.reminders, beforePrayerMin: +e.target.value || 0 } })} /></label>
          <p className="muted small">أذكار المساء: بعد المغرب. وتذكير متابعة لأذكار الصباح قبل العصر بساعة.</p>
          <p className="muted small">مراجعة اليوم: لحد ما التنبيهات تشتغل، أول ما تفتحي التطبيق بعد الميعاد ده هتلاقي كارت «عملتي إيه النهارده؟» في الرئيسية.</p>
        </div>
      </section>
      <InstallHelp />
      <section className="card">
        <h2 style={{ marginBottom: 10 }}>المصادر</h2>
        <p className="small">القرآن: {QURAN_SOURCE.text} <a href={QURAN_SOURCE.link} target="_blank" rel="noreferrer">QuranEnc</a></p>
        <p className="small" style={{ marginTop: 6 }}>{TAJWEED_SOURCE}</p>
        <p className="small" style={{ marginTop: 6 }}>{AUDIO_SOURCE}</p>
        <p className="small" style={{ marginTop: 6 }}>الأذكار: {ADHKAR_SOURCE.book}، {ADHKAR_SOURCE.author}.</p>
        <p className="small" style={{ marginTop: 6 }}>المواقيت: مكتبة Adhan للحساب الفلكي، بطريقة الهيئة المصرية العامة للمساحة افتراضيًا، بتوقيت القاهرة.</p>
      </section>
      <section className="card">
        <h2 style={{ marginBottom: 10 }}>إعادة البداية</h2>
        <p className="muted small">ده بيمسح كل بياناتك من الموبايل ده. خدي نسخة احتياطية الأول من صفحة «رحلتي».</p>
        <ResetButton onDone={onClose} />
      </section>
    </div>
  );
}

function ResetButton({ onDone }: { onDone: () => void }) {
  const [sure, setSure] = useState(false);
  return sure ? (
    <div className="row" style={{ marginTop: 10 }}>
      <button className="btn grow" style={{ background: 'var(--red)', color: '#fff', borderColor: 'var(--red)' }} onClick={() => { replaceState(defaultState()); onDone(); }}>أيوه امسحي كل حاجة</button>
      <button className="btn grow" onClick={() => setSure(false)}>لأ</button>
    </div>
  ) : <button className="btn block" style={{ marginTop: 10 }} onClick={() => setSure(true)}>امسحي البيانات</button>;
}

export function InstallHelp() {
  const standalone = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone);
  return (
    <section className="card">
      <h2 style={{ marginBottom: 10 }}>تثبيت رفيق على الآيفون</h2>
      {standalone ? <p className="small">رفيق متثبّت على الشاشة الرئيسية ✓</p> : (
        <ol className="small" style={{ paddingInlineStart: 20, margin: 0, display: 'grid', gap: 4 }}>
          <li>افتحي الرابط من <b>Safari</b>.</li>
          <li>اضغطي زرار المشاركة (المربع اللي طالع منه سهم) تحت.</li>
          <li>اختاري <b>«إضافة إلى الشاشة الرئيسية»</b> (Add to Home Screen).</li>
          <li>اضغطي «إضافة». هتلاقي أيقونة رفيق جنب تطبيقاتك.</li>
        </ol>
      )}
    </section>
  );
}
