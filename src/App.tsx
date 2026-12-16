import { useEffect, useState } from 'react';
import { Icon } from './components/Icon';
import { Sheet } from './components/ui';
import { registerToast } from './hooks';
import { inAppBrowser, setState, storageOK, useStore } from './store';
import { Home } from './screens/Home';
import { Quran } from './screens/Quran';
import { Adhkar } from './screens/Adhkar';
import { Learn, LearnTab } from './screens/Learn';
import { Journey } from './screens/Journey';
import { Hifz } from './screens/Hifz';
import { Review } from './screens/Review';
import { Wird } from './screens/Wird';
import { Prayer } from './screens/Prayer';
import { More } from './screens/More';
import { useToday } from './hooks';
import { CelebrationLayer } from './components/Celebrate';
import { useCelebrations } from './celebrations';
import { GoalPicker, StartPicker, InstallHelp, LocationPicker, Settings, ThemePicker } from './screens/Settings';

const TABS = [
  { key: 'home', label: 'الرئيسية', icon: 'home' },
  { key: 'wird', label: 'ورد اليوم', icon: 'book' },
  { key: 'hifz', label: 'الحفظ', icon: 'headphones' },
  { key: 'adhkar', label: 'الأذكار', icon: 'beads' },
  { key: 'prayer', label: 'الصلاة', icon: 'mosque' },
  { key: 'more', label: 'المزيد', icon: 'more' },
];
// Screens opened from inside a tab light up that tab.
// Memorization has its own tab: it is not the daily khatma wird.
const PARENT: Record<string, string> = { quran: 'wird', learn: 'more', journey: 'home' };

function useThemeAttrs() {
  const theme = useStore(s => s.settings.theme);
  const mode = useStore(s => s.settings.mode);
  const [sysDark, setSysDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const f = () => setSysDark(mq.matches);
    mq?.addEventListener?.('change', f);
    return () => mq?.removeEventListener?.('change', f);
  }, []);
  const m = mode === 'auto' ? (sysDark ? 'dark' : 'light') : mode;
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = theme; el.dataset.mode = m;
    const bg = getComputedStyle(el).getPropertyValue('--bg').trim();
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg || '#2b2350');
  }, [theme, m]);
}

export function App() {
  useThemeAttrs();
  const onboarded = useStore(s => s.onboarded);
  const lastPage = useStore(s => s.lastPage);
  const initial = location.hash.slice(1) || 'home';
  const [tab, setTab] = useState(() => (initial === 'review' ? 'home' : initial));
  const [review, setReview] = useState(initial === 'review');
  const today = useToday();
  useCelebrations();
  const [page, setPage] = useState(lastPage);
  const [adhkarSec, setAdhkarSec] = useState('');
  const [learnTab, setLearnTab] = useState<LearnTab>('today');
  const [storyId, setStoryId] = useState<string | null>(null);
  const [settings, setSettings] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => { registerToast(m => { setMsg(m); setTimeout(() => setMsg(x => (x === m ? null : x)), 2200); }); }, []);
  useEffect(() => { if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab); }, [tab]);
  useEffect(() => { try { navigator.storage?.persist?.(); } catch { /* ignore */ } }, []);

  if (!onboarded) return <><StorageWarning /><Onboarding /></>;

  const nav = {
    go: (t: string, opt?: { page?: number; section?: string }) => {
      if (opt?.page) setPage(opt.page);
      if (t === 'adhkar') setAdhkarSec(opt?.section ?? '');
      setTab(t); window.scrollTo({ top: 0 });
    },
    openSettings: () => setSettings(true),
    openReview: () => setReview(true),
  };

  return (
    <>
      <StorageWarning />
      <main className="app">
        {tab === 'home' && <Home nav={nav} />}
        {tab === 'wird' && <Wird openPage={p => nav.go('quran', { page: p })} />}
        {tab === 'quran' && <Quran page={page} setPage={setPage} openStory={id => { setStoryId(id); setLearnTab('stories'); nav.go('learn'); }} openHifz={() => nav.go('hifz')} backToWird={() => nav.go('wird')} />}
        {tab === 'prayer' && <Prayer />}
        {tab === 'more' && <More nav={nav} />}
        {tab === 'adhkar' && <Adhkar sectionKey={adhkarSec} setSection={setAdhkarSec} />}
        {tab === 'learn' && <Learn tab={learnTab} setTab={setLearnTab} openPage={p => nav.go('quran', { page: p })} storyId={storyId} setStoryId={setStoryId} />}
        {tab === 'journey' && <Journey />}
        {tab === 'hifz' && <Hifz openPage={p => nav.go('quran', { page: p })} back={() => nav.go('home')} />}
      </main>
      <nav className="nav" aria-label="التنقل">
        <div className="nav-in">
          {TABS.map(t => (
            <button key={t.key} className={tab === t.key || PARENT[tab] === t.key ? 'on' : ''} aria-current={tab === t.key ? 'page' : undefined} onClick={() => nav.go(t.key)}>
              <Icon name={t.icon} />{t.label}
            </button>
          ))}
        </div>
      </nav>
      <Sheet open={settings} onClose={() => setSettings(false)} title="الإعدادات">
        <Settings onClose={() => setSettings(false)} />
      </Sheet>
      <Sheet open={review} onClose={() => setReview(false)} title="عملتي إيه النهارده؟">
        <Review day={today} onClose={() => setReview(false)} openHifz={() => { setReview(false); nav.go('hifz'); }} />
      </Sheet>
      {msg && <div className="toast" role="status">{msg}</div>}
      <CelebrationLayer />
    </>
  );
}

function Onboarding() {
  const [step, setStep] = useState(0);
  const steps = [
    {
      title: 'أهلًا بيكي في رفيق',
      body: (
        <div className="stack center">
          <img src="icons/icon-192.png" alt="" width={96} height={96} style={{ borderRadius: 24, margin: '0 auto' }} />
          <p style={{ fontSize: 20, fontWeight: 600 }}>خطوة صغيرة كل يوم، تقرّبك من ربنا.</p>
          <p className="muted">رفيق بيساعدك تتابعي صلاتك وورد القرآن والأذكار بهدوء، من غير ضغط ولا لوم. نظبط مع بعض كام حاجة بسيطة.</p>
        </div>
      ),
    },
    { title: 'اختاري الشكل اللي يريّحك', body: <ThemePicker /> },
    { title: 'ورد القرآن', body: <div className="stack" style={{ gap: 18 }}><GoalPicker /><StartPicker /></div> },
    { title: 'مكانك عشان مواقيت الصلاة', body: <LocationPicker /> },
    {
      title: 'جاهزين',
      body: (
        <div className="stack">
          <p>تقدري تغيّري أي حاجة من دول بعدين من زرار الإعدادات في الرئيسية.</p>
          <InstallHelp />
          <p className="muted small">بياناتك بتتحفظ على الموبايل ده. التنبيهات وحفظ البيانات أونلاين جايين في المراحل الجاية.</p>
        </div>
      ),
    },
  ];
  const s = steps[step];
  return (
    <main className="app" style={{ paddingBottom: 40 }}>
      <div className="row" style={{ gap: 6, marginBottom: 18 }}>
        {steps.map((_, i) => <i key={i} style={{ flex: 1, height: 5, borderRadius: 9, background: i <= step ? 'var(--accent)' : 'var(--line)' }} />)}
      </div>
      <h1 style={{ marginBottom: 16 }}>{s.title}</h1>
      <div className="card">{s.body}</div>
      <div className="row" style={{ marginTop: 16 }}>
        {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>رجوع</button>}
        <button className="btn primary grow" onClick={() => step < steps.length - 1 ? setStep(step + 1) : setState(st => ({ ...st, onboarded: true }))}>
          {step < steps.length - 1 ? 'التالي' : 'يلا نبدأ'}
        </button>
      </div>
    </main>
  );
}

function StorageWarning() {
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
  const [hidden, setHidden] = useState(false);
  if (hidden || (storageOK && (!inAppBrowser || standalone))) return null;
  return (
    <div className="storage-warn" role="alert">
      <b>تنبيه: تقدمك ممكن يضيع</b>
      <p>{storageOK
        ? 'إنتي فاتحة رفيق من جوه تطبيق تاني (زي فيسبوك أو واتساب)، وده بيمسح اللي بتسجليه لما تقفليه. افتحي اللينك في Chrome أو Safari، وبعدها ضيفيه على الشاشة الرئيسية.'
        : 'المتصفح ده مش بيحفظ البيانات (ممكن يكون وضع التصفح الخفي). افتحي رفيق في Chrome أو Safari العادي، وبعدها ضيفيه على الشاشة الرئيسية.'}</p>
      <button className="btn" onClick={() => setHidden(true)}>تمام</button>
    </div>
  );
}
