import { Icon } from '../components/Icon';

const SOURCES = [
  { name: 'دار الإفتاء المصرية', desc: 'الفتاوى الرسمية في مصر', url: 'https://www.dar-alifta.org' },
  { name: 'الأزهر الشريف', desc: 'البوابة الرسمية للأزهر', url: 'https://www.azhar.eg' },
  { name: 'Quran.com', desc: 'القرآن والتفاسير المعتمدة (مؤسسة Quran Foundation)', url: 'https://quran.com/ar' },
  { name: 'الدرر السنية: الموسوعة الحديثية', desc: 'البحث عن حديث ودرجته', url: 'https://dorar.net/hadith' },
];

export function Learn() {
  return (
    <div>
      <header className="top"><div><h1>اتعلم كل يوم</h1><p className="muted small">علم نافع بمصدره</p></div></header>
      <section className="card">
        <div className="card-h"><h2><Icon name="sparkle" />جاي قريب إن شاء الله</h2></div>
        <p>البطاقة اليومية (فقه، عقيدة، سيرة، أسماء الله الحسنى، آداب…) وقصص الأنبياء والتفسير وصور الستوري هيتبنوا في المرحلة الثالثة.</p>
        <p className="muted small" style={{ marginTop: 8 }}>كل بطاقة هيكون معاها مصدرها، ومش هنعرض أي محتوى ديني من غير مرجع موثّق. عشان كده مش حاطين بطاقات تجريبية هنا.</p>
      </section>
      <section className="card">
        <div className="card-h"><h2><Icon name="search" />مصادر موثوقة تقدري ترجعي لها دلوقتي</h2></div>
        <div className="list">
          {SOURCES.map(s => (
            <a key={s.url} className="li" href={s.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>
              <span className="grow"><b>{s.name}</b><br /><span className="muted small">{s.desc}</span></span>
              <Icon name="next" size={18} />
            </a>
          ))}
        </div>
      </section>
      <section className="card">
        <div className="card-h"><h2><Icon name="note" />المساعد «دليل»</h2></div>
        <p className="muted">مساعد بيجاوب على أسئلتك من مصادر موثّقة وبيكتب المرجع مع كل إجابة. ده في المرحلة الرابعة، ومش هيشتغل غير بعد ما نختار خدمة ذكاء اصطناعي بموافقتك.</p>
      </section>
    </div>
  );
}
