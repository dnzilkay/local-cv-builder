import type { Metadata } from "next";
import Link from "next/link";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";

export const metadata: Metadata = {
  title: "Gizlilik",
  description: "Local CV Builder’ın CV verilerini nasıl cihazında tuttuğunu ve hangi tarayıcı depolama alanlarını kullandığını öğren.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <main className="legal-shell">
      <AppHeader />
      <article className="legal-page">
        <p className="eyebrow">Gizlilik · Privacy</p>
        <h1>CV’n sana ait.<br />Verin de öyle.</h1>
        <p className="legal-lead">
          Local CV Builder yerel öncelikli çalışır. CV içeriğin, içe aktardığın belge ve oluşturduğun PDF uygulamanın kendi sunucusuna gönderilmez.
        </p>

        <div className="legal-callout">
          <strong>Kısa cevap</strong>
          <p>Hesap yok, izleme analitiği yok, reklam profili yok. CV kayıtların bu tarayıcının IndexedDB alanında tutulur.</p>
        </div>

        <div className="legal-sections">
          <section>
            <h2>Nerede saklanır?</h2>
            <p>CV kayıtları IndexedDB’de; dil ve tema gibi küçük tercihler localStorage’da saklanır. PWA desteği, uygulama dosyalarını çevrimdışı kullanabilmek için tarayıcı önbelleğinden yararlanır.</p>
          </section>
          <section>
            <h2>Belgelere ne olur?</h2>
            <p>İçe aktarılan PDF veya JSON dosyası tarayıcıda işlenir. PDF oluşturma ve ATS metin katmanı kontrolü de cihazında gerçekleşir. Belge içeriği bir uzak işleme servisine yüklenmez.</p>
          </section>
          <section>
            <h2>Ağ istekleri</h2>
            <p>Tarayıcın uygulamayı açmak için barındırma sağlayıcısından kod, yazı tipi ve diğer statik dosyaları indirir. GitHub gibi bir dış bağlantıya tıklarsan o hizmetin kendi gizlilik koşulları geçerli olur.</p>
          </section>
          <section>
            <h2>Verini nasıl silersin?</h2>
            <p>CV’lerini uygulama içinden silebilir veya tarayıcının site verilerini temizleyebilirsin. Tarayıcı verilerini temizlemek kalıcı olabilir; önemli belgeler için JSON yedeği indirmeni öneririz.</p>
          </section>
          <section>
            <h2>Açık kaynak</h2>
            <p>Uygulamanın nasıl çalıştığını kaynak kodundan inceleyebilir, hata bildirebilir veya katkıda bulunabilirsin.</p>
            <a className="text-link" href="https://github.com/dnzilkay/local-cv-builder" rel="noreferrer" target="_blank">Kaynak kodunu GitHub’da gör</a>
          </section>
        </div>

        <div className="legal-back"><Link className="secondary-button" href="/">← Ana sayfaya dön</Link></div>
      </article>
      </main>
      <AppFooter />
    </>
  );
}
