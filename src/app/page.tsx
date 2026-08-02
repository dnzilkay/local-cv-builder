"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import type { Locale } from "@/types/resume";

export default function Home() {
  const [locale, setLocale] = useState<Locale>("tr");
  const text = landingText[locale];

  useEffect(() => {
    queueMicrotask(() => {
      const preferred = getLocalePreference();
      setLocale(preferred);
      document.documentElement.lang = preferred;
    });
  }, []);

  function changeLocale(next: Locale) {
    setLocale(next);
    setLocalePreference(next);
    document.documentElement.lang = next;
  }

  return (
    <main className="landing-shell">
      <AppHeader locale={locale} onLocaleChange={changeLocale} />
      <section className="landing-hero">
        <div className="hero-copy">
          <p className="eyebrow">{text.eyebrow}</p>
          <h1>{text.titleBefore} <em>{text.titleAccent}</em>{text.titleAfter}</h1>
          <p className="hero-lead">{text.lead}</p>
          <div className="hero-actions">
            <Link className="primary-button large" href="/builder">{text.start}</Link>
            <a className="text-link" href="#how">{text.how} ↓</a>
          </div>
          <div className="trust-row">
            <span>✓ {text.noAccount}</span>
            <span>✓ {text.localData}</span>
            <span>✓ TR / EN</span>
          </div>
        </div>
        <div className="hero-document" aria-label={text.sampleLabel}>
          <div className="mini-paper">
            <div className="mini-name">ADA YILMAZ</div>
            <div className="mini-contact">Software Engineer · Istanbul</div>
            <h3>PROFESSIONAL SUMMARY</h3><p /><p className="short" />
            <h3>EXPERIENCE</h3>
            <div className="mini-row"><b /><i /></div><p /><p /><p className="short" />
            <h3>EDUCATION</h3><div className="mini-row"><b /><i /></div><p />
            <h3>SKILLS</h3><p /><p className="short" />
          </div>
          <span className="ats-badge"><strong>92</strong> {text.atsScore}</span>
        </div>
      </section>
      <section className="feature-strip" id="how">
        {text.features.map((feature, index) => (
          <div key={feature.title}><span>0{index + 1}</span><strong>{feature.title}</strong><p>{feature.body}</p></div>
        ))}
      </section>
    </main>
  );
}

const landingText = {
  tr: {
    eyebrow: "Açık kaynak · yerel · backendsiz",
    titleBefore: "CV’nin kontrolü",
    titleAccent: "sende",
    titleAfter: " kalsın.",
    lead: "Bölümleri kendin adlandır, kendin yerleştir; sayfa düzenini ve tipografiyi tek tek ayarla. Önizleme ile PDF birebir aynı, içeriğin yalnızca tarayıcında kalır.",
    start: "CV oluşturmaya başla",
    how: "Nasıl çalışır?",
    noAccount: "Hesap gerekmez",
    localData: "Veriler cihazında",
    sampleLabel: "CV örneği",
    atsScore: "ATS skoru",
    features: [
      { title: "Düzeni sen kur", body: "Bölümleri sürükle, adlandır, sütuna yerleştir; yazı tipini ve boşlukları ayarla." },
      { title: "Sayfayı canlı gör", body: "Gerçek A4 sayfalarında anlık önizleme, sayfa sayısı denetimi ve sığdırma yardımı." },
      { title: "Kontrol et ve indir", body: "PDF cihazında üretilir; metni geri okunarak ATS açısından doğrulanır." },
    ],
  },
  en: {
    eyebrow: "Open source · local · backend-free",
    titleBefore: "Keep control of your resume",
    titleAccent: "in your hands",
    titleAfter: ".",
    lead: "Name and arrange every section yourself; fine-tune the page layout and typography. The preview matches the PDF, and your content stays in your browser.",
    start: "Start building your resume",
    how: "How does it work?",
    noAccount: "No account required",
    localData: "Data stays on your device",
    sampleLabel: "Resume example",
    atsScore: "ATS score",
    features: [
      { title: "Build your layout", body: "Drag, rename and place sections into columns; adjust fonts and spacing." },
      { title: "Preview every page", body: "See live A4 pages, page-count checks and fit-to-page guidance." },
      { title: "Check and download", body: "The PDF is created on your device and its text is read back for ATS verification." },
    ],
  },
} satisfies Record<Locale, {
  eyebrow: string;
  titleBefore: string;
  titleAccent: string;
  titleAfter: string;
  lead: string;
  start: string;
  how: string;
  noAccount: string;
  localData: string;
  sampleLabel: string;
  atsScore: string;
  features: Array<{ title: string; body: string }>;
}>;
