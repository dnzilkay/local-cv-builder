import type { Metadata } from "next";
import Link from "next/link";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { BrandLogo } from "@/components/BrandLogo";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <>
      <main className="not-found-shell">
      <AppHeader />
      <section className="not-found-page">
        <div className="not-found-mark" aria-hidden="true">
          <BrandLogo />
          <span>404</span>
        </div>
        <p className="eyebrow">Sayfa bulunamadı · Page not found</p>
        <h1>Bu sayfa CV’den çıkarılmış gibi görünüyor.</h1>
        <p>Bağlantı değişmiş veya sayfa artık burada olmayabilir. Ana sayfaya dönebilir ya da cihazındaki CV’leri açabilirsin.</p>
        <div className="not-found-actions">
          <Link className="primary-button large" href="/">Ana sayfaya dön</Link>
          <Link className="secondary-button large" href="/resumes">CV’lerimi aç</Link>
        </div>
      </section>
      </main>
      <AppFooter />
    </>
  );
}
