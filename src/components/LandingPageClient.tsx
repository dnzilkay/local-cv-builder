"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { BrandLogo } from "@/components/BrandLogo";
import { createBlankDocument } from "@/lib/defaults";
import { loadAllDocuments, saveDocument } from "@/lib/db";
import { findReusableDraft } from "@/lib/drafts";
import { startFromContent } from "@/lib/onboarding";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import { startWizard } from "@/lib/wizard";
import type { Locale, ResumeDocument } from "@/types/resume";

const ResumeImportDialog = dynamic(
  () => import("@/components/ResumeImportDialog").then((module) => module.ResumeImportDialog),
  { ssr: false },
);

export function LandingPageClient() {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>("tr");
  const [creating, setCreating] = useState(false);
  const [resumeImportOpen, setResumeImportOpen] = useState(false);
  const [status, setStatus] = useState("");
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

  async function createWithWizard() {
    if (creating) return;
    setCreating(true);
    setStatus("");
    try {
      const reusableCandidate = findReusableDraft(await loadAllDocuments());
      const reusable = reusableCandidate?.locale === locale ? reusableCandidate : undefined;
      const document = reusable ?? (await saveDocument(
        locale === "tr" ? startWizard(createBlankDocument(locale)) : createBlankDocument(locale),
      ));
      router.push(locale === "tr" ? `/builder/wizard/${document.id}` : `/builder/${document.id}`);
    } catch {
      setStatus(text.startFailed);
      setCreating(false);
    }
  }

  async function importLocalResume(source: ResumeDocument) {
    const { cv } = await startFromContent(source, source.header.fullName || source.title);
    setResumeImportOpen(false);
    router.push(`/builder/${cv.id}`);
  }

  return (
    <main className="landing-shell">
      <a className="skip-link" href="#main-content">{text.skip}</a>
      <AppHeader locale={locale} onLocaleChange={changeLocale} />

      <section className="landing-hero" id="main-content">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-copy">
          <p className="eyebrow"><span aria-hidden="true" />{text.eyebrow}</p>
          <h1>{text.titleBefore} <em>{text.titleAccent}</em>{text.titleAfter}</h1>
          <p className="hero-lead">{text.lead}</p>
          <div className="hero-actions">
            <button className="primary-button large" type="button" onClick={() => void createWithWizard()} disabled={creating}>
              {creating ? text.starting : text.start}<span aria-hidden="true">→</span>
            </button>
            <button className="secondary-button large" type="button" onClick={() => setResumeImportOpen(true)}>
              {text.importExisting}
            </button>
          </div>
          <div className="hero-sub-links">
            <Link className="text-link" href="/templates">{text.exploreTemplates}</Link>
            <a className="text-link" href="#how">{text.how} ↓</a>
          </div>
          {status && <p className="hero-status" role="alert">{status}</p>}
          <ul className="trust-row" aria-label={text.trustLabel}>
            <li><span aria-hidden="true">✓</span>{text.noAccount}</li>
            <li><span aria-hidden="true">✓</span>{text.localData}</li>
            <li><span aria-hidden="true">✓</span>{text.openSource}</li>
          </ul>
        </div>

        <div className="product-preview" aria-label={text.sampleLabel} role="img">
          <div className="preview-orbit preview-orbit-one" aria-hidden="true" />
          <div className="preview-orbit preview-orbit-two" aria-hidden="true" />
          <div className="preview-window">
            <div className="preview-window-bar" aria-hidden="true">
              <i /><i /><i />
              <span>{text.previewTitle}</span>
              <b>{text.saved}</b>
            </div>
            <div className="preview-workspace" aria-hidden="true">
              <div className="preview-controls">
                <span>{text.previewContent}</span>
                <b />
                <i /><i /><i />
                <span>{text.previewDesign}</span>
                <i /><i />
              </div>
              <div className="mini-paper">
                <div className="mini-name">DENİZ İLKAY</div>
                <div className="mini-contact">{text.sampleRole}</div>
                <h3>{text.sampleSummary}</h3><p /><p className="short" />
                <h3>{text.sampleExperience}</h3>
                <div className="mini-row"><b /><i /></div><p /><p /><p className="short" />
                <h3>{text.sampleEducation}</h3><div className="mini-row"><b /><i /></div><p />
                <h3>{text.sampleSkills}</h3><p /><p className="short" />
              </div>
            </div>
          </div>
          <span aria-hidden="true" className="floating-proof proof-ats"><strong>96</strong><small>{text.atsScore}</small></span>
          <span aria-hidden="true" className="floating-proof proof-local"><i>●</i>{text.staysLocal}</span>
        </div>
      </section>

      <section className="proof-section" aria-label={text.proofTitle}>
        <div className="proof-intro">
          <p className="eyebrow">{text.proofEyebrow}</p>
          <h2>{text.proofTitle}</h2>
        </div>
        <div className="proof-grid">
          {text.proofs.map((proof, index) => (
            <article key={proof.title}>
              <span aria-hidden="true">0{index + 1}</span>
              <div><strong>{proof.title}</strong><p>{proof.body}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="how-section" id="how">
        <div className="how-head">
          <p className="eyebrow">{text.howEyebrow}</p>
          <h2>{text.howTitle}</h2>
          <p className="how-lead">{text.howLead}</p>
        </div>
        <div className="feature-strip">
          {text.features.map((feature, index) => (
            <article key={feature.title}><span>0{index + 1}</span><strong>{feature.title}</strong><p>{feature.body}</p></article>
          ))}
        </div>
      </section>

      <section className="landing-cta">
        <div>
          <p className="eyebrow">{text.ctaEyebrow}</p>
          <h2>{text.ctaTitle}</h2>
          <p>{text.ctaLead}</p>
        </div>
        <button className="primary-button large" type="button" onClick={() => void createWithWizard()} disabled={creating}>
          {creating ? text.starting : text.start}<span aria-hidden="true">→</span>
        </button>
      </section>

      <footer className="landing-footer">
        <div className="footer-brand">
          <BrandLogo />
          <div><strong>Local CV Builder</strong><span>{text.footerNote}</span></div>
        </div>
        <nav aria-label={text.footerNavigation}>
          <Link href="/templates">{text.templates}</Link>
          <Link href="/privacy">{text.privacy}</Link>
          <Link href="/resumes">{text.myResumes}</Link>
          <a href="https://github.com/dnzilkay/local-cv-builder" rel="noreferrer" target="_blank">GitHub</a>
        </nav>
      </footer>

      {resumeImportOpen && (
        <ResumeImportDialog locale={locale} onClose={() => setResumeImportOpen(false)} onImport={importLocalResume} />
      )}
    </main>
  );
}

const landingText = {
  tr: {
    skip: "Ana içeriğe geç",
    eyebrow: "Açık kaynak · hesapsız · cihazında",
    titleBefore: "CV’n öne çıksın.",
    titleAccent: "Verilerin",
    titleAfter: " sende kalsın.",
    lead: "İçeriğini adım adım oluştur, tasarımını gerçek zamanlı gör ve ATS tarafından okunabilen PDF’ini indir. Hesap yok; CV kayıtların bu cihazdan ayrılmaz.",
    start: "Yeni CV oluştur",
    importExisting: "Mevcut CV’yi getir",
    exploreTemplates: "Şablonları keşfet",
    starting: "Hazırlanıyor…",
    startFailed: "CV taslağı oluşturulamadı. Lütfen tekrar dene.",
    how: "Nasıl çalışır?",
    howEyebrow: "Üç yalın adım",
    howTitle: "İçerikten güçlü bir PDF’e.",
    howLead: "Kurulum ve hesap yok. Bilgilerini bir kez topla, tasarımını seç ve işe alım sistemlerinin okuyabildiği PDF’ini indir.",
    noAccount: "Hesap gerekmez",
    localData: "Kayıtlar cihazında",
    openSource: "Açık kaynak",
    trustLabel: "Ürün güvenceleri",
    sampleLabel: "Local CV Builder ürün önizlemesi",
    previewTitle: "Deniz İlkay · CV",
    saved: "Kaydedildi",
    previewContent: "İçerik",
    previewDesign: "Tasarım",
    atsScore: "ATS skoru",
    staysLocal: "Cihazında kalır",
    sampleRole: "Yazılım Geliştirici · İstanbul",
    sampleSummary: "PROFESYONEL ÖZET",
    sampleExperience: "DENEYİM",
    sampleEducation: "EĞİTİM",
    sampleSkills: "YETKİNLİKLER",
    proofEyebrow: "Kontrol gerçekten sende",
    proofTitle: "CV hazırlamanın daha sakin yolu.",
    proofs: [
      { title: "Önce mahremiyet", body: "Yazdıkların kendi tarayıcında saklanır. Bir hesap ya da uzak belge sunucusu gerekmez." },
      { title: "Ölçülen ATS çıktısı", body: "PDF’in metin katmanı yeniden okunur; ayrıştırılabilirlik tahminle değil gerçek çıktıyla kontrol edilir." },
      { title: "Gördüğün sonuç", body: "Sayfa kırılımları, tipografi ve boşluklar indirmeden önce gerçek zamanlı önizlemede görünür." },
    ],
    features: [
      { title: "İçeriğini oluştur", body: "Kısa sorularla yalnızca ihtiyacın olan bölümleri doldur; hiçbir alan zorunlu değil." },
      { title: "Görerek düzenle", body: "İçeriği ve tasarımı PDF önizlemesi yanında düzenle; sonucu sürpriz yaşamadan gör." },
      { title: "PDF’ini indir", body: "PDF’i ve ATS kontrolünü tarayıcında oluştur; belge kendi sunucumuza gönderilmez." },
    ],
    ctaEyebrow: "İlk taslak birkaç dakika uzakta",
    ctaTitle: "CV’ni bugün toparla.",
    ctaLead: "Ücretsiz, açık kaynak ve hesap gerektirmiyor.",
    footerNote: "CV kayıtların tarayıcında tutulur.",
    footerNavigation: "Alt gezinme",
    templates: "Şablonlar",
    privacy: "Gizlilik",
    myResumes: "CV’lerim",
  },
  en: {
    skip: "Skip to main content",
    eyebrow: "Open source · no account · on your device",
    titleBefore: "Make your resume stand out.",
    titleAccent: "Keep your data",
    titleAfter: " with you.",
    lead: "Shape your content step by step, preview the design as you work, and download an ATS-readable PDF. No account; your resume records never leave this device.",
    start: "Create a new resume",
    importExisting: "Bring in an existing resume",
    exploreTemplates: "Explore templates",
    starting: "Preparing…",
    startFailed: "The resume draft could not be created. Please try again.",
    how: "How does it work?",
    howEyebrow: "Three simple steps",
    howTitle: "From content to a strong PDF.",
    howLead: "No account and no setup. Gather your details once, choose your design, and download a PDF hiring systems can read.",
    noAccount: "No account required",
    localData: "Records stay on device",
    openSource: "Open source",
    trustLabel: "Product assurances",
    sampleLabel: "Local CV Builder product preview",
    previewTitle: "Deniz İlkay · Resume",
    saved: "Saved",
    previewContent: "Content",
    previewDesign: "Design",
    atsScore: "ATS score",
    staysLocal: "Stays on device",
    sampleRole: "Software Developer · Istanbul",
    sampleSummary: "PROFESSIONAL SUMMARY",
    sampleExperience: "EXPERIENCE",
    sampleEducation: "EDUCATION",
    sampleSkills: "SKILLS",
    proofEyebrow: "Keep meaningful control",
    proofTitle: "A calmer way to build a resume.",
    proofs: [
      { title: "Privacy first", body: "What you write is stored in your own browser. No account or remote document server is required." },
      { title: "Measured ATS output", body: "The PDF text layer is read back, so parseability is checked against the real output—not a guess." },
      { title: "What you see is what you get", body: "Page breaks, typography, and spacing appear in the live preview before you download." },
    ],
    features: [
      { title: "Shape your content", body: "Answer short prompts and fill only the sections you need; no field is required." },
      { title: "Edit while you preview", body: "Work beside the PDF preview, so the final result is never a surprise." },
      { title: "Download your PDF", body: "Create the PDF and run the ATS check in your browser; it is not sent to our server." },
    ],
    ctaEyebrow: "Your first draft is minutes away",
    ctaTitle: "Bring your resume together today.",
    ctaLead: "Free, open source, and no account required.",
    footerNote: "Resume records stay in your browser.",
    footerNavigation: "Footer navigation",
    templates: "Templates",
    privacy: "Privacy",
    myResumes: "My resumes",
  },
} satisfies Record<Locale, {
  skip: string;
  eyebrow: string;
  titleBefore: string;
  titleAccent: string;
  titleAfter: string;
  lead: string;
  start: string;
  importExisting: string;
  exploreTemplates: string;
  starting: string;
  startFailed: string;
  how: string;
  howEyebrow: string;
  howTitle: string;
  howLead: string;
  noAccount: string;
  localData: string;
  openSource: string;
  trustLabel: string;
  sampleLabel: string;
  previewTitle: string;
  saved: string;
  previewContent: string;
  previewDesign: string;
  atsScore: string;
  staysLocal: string;
  sampleRole: string;
  sampleSummary: string;
  sampleExperience: string;
  sampleEducation: string;
  sampleSkills: string;
  proofEyebrow: string;
  proofTitle: string;
  proofs: Array<{ title: string; body: string }>;
  features: Array<{ title: string; body: string }>;
  ctaEyebrow: string;
  ctaTitle: string;
  ctaLead: string;
  footerNote: string;
  footerNavigation: string;
  templates: string;
  privacy: string;
  myResumes: string;
}>;
