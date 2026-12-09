import { useEffect, useState } from 'react';
import { Sheet } from './ui';
import { Icon } from './Icon';
import { renderStory, ShareContent } from '../lib/shareImage';
import { ThemeKey, useStore } from '../store';
import { THEMES } from '../screens/Settings';
import { toast } from '../hooks';

export function ShareSheet({ content, onClose }: { content: ShareContent | null; onClose: () => void }) {
  const cur = useStore(s => s.settings.theme);
  const [theme, setTheme] = useState<ThemeKey>(cur);
  const [dark, setDark] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!content) return;
    let alive = true; let u: string | null = null;
    setBlob(null);
    renderStory(content, theme, dark ? 'dark' : 'light').then(b => {
      if (!alive) return;
      u = URL.createObjectURL(b); setBlob(b); setUrl(u);
    }).catch(() => toast('ماقدرناش نعمل الصورة'));
    return () => { alive = false; if (u) URL.revokeObjectURL(u); };
  }, [content, theme, dark]);

  if (!content) return null;
  const file = blob ? new File([blob], 'rafiq-story.png', { type: 'image/png' }) : null;
  const canShare = !!file && !!navigator.canShare?.({ files: [file] });

  const share = async () => {
    if (!file) return;
    try { await navigator.share({ files: [file] }); }
    catch (e) { if ((e as Error).name !== 'AbortError') toast('المشاركة مش متاحة هنا. احفظي الصورة وانشريها.'); }
  };
  const save = () => {
    if (!url) return;
    const a = document.createElement('a'); a.href = url; a.download = 'rafiq-story.png';
    document.body.appendChild(a); a.click(); a.remove();
  };

  return (
    <Sheet open onClose={onClose} title="صورة ستوري">
      <div className="seg" style={{ marginBottom: 10 }}>
        {THEMES.map(t => <button key={t.key} className={'chip' + (theme === t.key ? ' on' : '')} onClick={() => setTheme(t.key)}>{t.name}</button>)}
        <button className={'chip' + (dark ? ' on' : '')} onClick={() => setDark(!dark)}>غامق</button>
      </div>
      <div style={{ display: 'grid', placeItems: 'center', minHeight: 300 }}>
        {url && blob ? <img src={url} alt="معاينة صورة الستوري" style={{ width: 'min(62vw, 270px)', aspectRatio: '9/16', borderRadius: 18, boxShadow: '0 16px 40px -20px rgba(0,0,0,.5)' }} /> : <p className="muted">بنجهّز الصورة…</p>}
      </div>
      <div className="row" style={{ marginTop: 14 }}>
        {canShare && <button className="btn primary grow" onClick={share}><Icon name="next" />شاركي (إنستجرام، فيسبوك…)</button>}
        <button className={'btn grow' + (canShare ? '' : ' primary')} onClick={save} disabled={!blob}><Icon name="download" />احفظي الصورة</button>
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>من زرار المشاركة اختاري Instagram أو Facebook وبعدين «ستوري». ولو مش ظاهر، احفظي الصورة وانشريها من التطبيق. على الآيفون كمان تقدري تضغطي على الصورة ضغطة طويلة وتختاري «حفظ في الصور».</p>
    </Sheet>
  );
}
