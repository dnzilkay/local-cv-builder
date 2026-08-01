import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";

export default function Home() {
  return (
    <main className="landing-shell">
      <AppHeader />
      <section className="landing-hero">
        <div className="hero-copy">
          <p className="eyebrow">Açık kaynak · yerel · backendsiz</p>
          <h1>CV’nin kontrolü <em>sende</em> kalsın.</h1>
          <p className="hero-lead">Bölümleri kendin adlandır, kendin yerleştir; sayfa düzenini ve tipografiyi tek tek ayarla. Önizleme ile PDF birebir aynı, içeriğin yalnızca tarayıcında kalır.</p>
          <div className="hero-actions">
            <Link className="primary-button large" href="/builder">CV oluşturmaya başla</Link>
            <a className="text-link" href="#how">Nasıl çalışır? ↓</a>
          </div>
          <div className="trust-row">
            <span>✓ Hesap gerekmez</span>
            <span>✓ Veriler cihazında</span>
            <span>✓ TR / EN</span>
          </div>
        </div>
        <div className="hero-document" aria-label="CV örneği">
          <div className="mini-paper">
            <div className="mini-name">ADA YILMAZ</div>
            <div className="mini-contact">Software Engineer · Istanbul</div>
            <h3>PROFESSIONAL SUMMARY</h3><p /><p className="short" />
            <h3>EXPERIENCE</h3>
            <div className="mini-row"><b /><i /></div><p /><p /><p className="short" />
            <h3>EDUCATION</h3><div className="mini-row"><b /><i /></div><p />
            <h3>SKILLS</h3><p /><p className="short" />
          </div>
          <span className="ats-badge"><strong>92</strong> ATS skoru</span>
        </div>
      </section>
      <section className="feature-strip" id="how">
        <div><span>01</span><strong>Düzeni sen kur</strong><p>Bölümleri sürükle, adlandır, sütuna yerleştir; yazı tipini ve boşlukları ayarla.</p></div>
        <div><span>02</span><strong>Sayfayı canlı gör</strong><p>Gerçek A4 sayfalarında anlık önizleme, sayfa sayısı denetimi ve sığdırma yardımı.</p></div>
        <div><span>03</span><strong>Kontrol et ve indir</strong><p>PDF cihazında üretilir; metni geri okunarak ATS açısından doğrulanır.</p></div>
      </section>
    </main>
  );
}
