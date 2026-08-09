"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { ResumeImportDialog } from "@/components/ResumeImportDialog";
import { createBlankDocument } from "@/lib/defaults";
import { loadAllDocuments, saveDocument } from "@/lib/db";
import { findReusableDraft } from "@/lib/drafts";
import { startFromContent } from "@/lib/onboarding";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import { startWizard } from "@/lib/wizard";
import type { Locale, ResumeDocument } from "@/types/resume";

export default function Home() {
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
      // Yarım bırakılmış boş bir taslak varsa yeni kayıt açmak yerine ona dönülür.
      const reusable = findReusableDraft(await loadAllDocuments());
      const document = reusable ?? (await saveDocument(startWizard(createBlankDocument(locale))));
      router.push(`/builder/wizard/${document.id}`);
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
      <AppHeader locale={locale} onLocaleChange={changeLocale} />
      <section className="landing-hero">
        <div className="hero-copy">
          <p className="eyebrow">{text.eyebrow}</p>
          <h1>{text.titleBefore} <em>{text.titleAccent}</em>{text.titleAfter}</h1>
          <p className="hero-lead">{text.lead}</p>
          <div className="hero-actions">
            <button className="primary-button large" type="button" onClick={() => void createWithWizard()} disabled={creating}>
              {creating ? text.starting : text.start}
            </button>
            <button className="secondary-button large" type="button" onClick={() => setResumeImportOpen(true)}>
              {text.importExisting}
            </button>
          </div>
          <div className="hero-sub-links">
            <Link className="text-link" href="/resumes">{text.myResumes}</Link>
            <a className="text-link" href="#how">{text.how} ↓</a>
          </div>
          {status && <p className="hero-status" role="alert">{status}</p>}
          <div className="trust-row">
            <span>✓ {text.noAccount}</span>
            <span>✓ {text.localData}</span>
            <span>✓ TR / EN</span>
          </div>
        </div>
        <div className="hero-document" aria-label={text.sampleLabel}>
          <div className="mini-paper">
            <div className="mini-name">ADA YILMAZ</div>
            <div className="mini-contact">{text.sampleRole}</div>
            <h3>{text.sampleSummary}</h3><p /><p className="short" />
            <h3>{text.sampleExperience}</h3>
            <div className="mini-row"><b /><i /></div><p /><p /><p className="short" />
            <h3>{text.sampleEducation}</h3><div className="mini-row"><b /><i /></div><p />
            <h3>{text.sampleSkills}</h3><p /><p className="short" />
          </div>
          <span className="ats-badge"><strong>✓</strong> {text.localCheck}</span>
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
            <div key={feature.title}><span>0{index + 1}</span><strong>{feature.title}</strong><p>{feature.body}</p></div>
          ))}
        </div>
      </section>
      <footer className="landing-footer">
        <div>
          <strong>Local CV Builder</strong>
          <span>{text.footerNote}</span>
        </div>
        <nav aria-label={text.footerNavigation}>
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
    eyebrow: "Açık kaynak · hesapsız · cihazında",
    titleBefore: "İyi bir CV hazırla.",
    titleAccent: "Kontrol",
    titleAfter: " sende kalsın.",
    lead: "İçeriğini adım adım oluştur, tasarımını gerçek zamanlı gör ve ATS tarafından okunabilen PDF’ini indir. Hesap yok; uygulamadaki kayıtların bu cihazda kalır.",
    start: "Yeni CV oluştur",
    importExisting: "Mevcut CV’yi getir",
    starting: "Hazırlanıyor…",
    startFailed: "CV taslağı oluşturulamadı. Lütfen tekrar dene.",
    how: "Nasıl çalışır?",
    howEyebrow: "Üç adım",
    howTitle: "Nasıl çalışır?",
    howLead: "Hesap yok, kurulum yok. Bilgini bir kez topla, tasarımını seç, PDF’ini cihazında indir.",
    noAccount: "Hesap gerekmez",
    localData: "Kayıtlar cihazında",
    sampleLabel: "CV örneği",
    localCheck: "Yerel içerik kontrolü",
    sampleRole: "Yazılım Mühendisi · İstanbul",
    sampleSummary: "PROFESYONEL ÖZET",
    sampleExperience: "DENEYİM",
    sampleEducation: "EĞİTİM",
    sampleSkills: "YETKİNLİKLER",
    footerNote: "Uygulamadaki CV kayıtların tarayıcında tutulur.",
    footerNavigation: "Alt gezinme",
    myResumes: "CV’lerim",
    features: [
      { title: "İçeriğini oluştur", body: "Sihirbazın kısa sorularıyla yalnızca ihtiyacın olan bölümleri doldur; hiçbir alan zorunlu değil." },
      { title: "Görerek düzenle", body: "İçeriğini ve tasarımını PDF önizlemesi yanında düzenle; sonucu sürpriz yaşamadan gör." },
      { title: "PDF’ini indir", body: "PDF’i ve ATS kontrolünü tarayıcında oluştur; uygulama bunları kendi sunucusuna göndermez." },
    ],
  },
  en: {
    eyebrow: "Open source · no account · on your device",
    titleBefore: "Build a strong resume.",
    titleAccent: "Keep control",
    titleAfter: " of it.",
    lead: "Shape your content step by step, see the design as you work, and download an ATS-readable PDF. No account; records saved in the app stay on this device.",
    start: "Create a new resume",
    importExisting: "Bring in an existing resume",
    starting: "Preparing…",
    startFailed: "The resume draft could not be created. Please try again.",
    how: "How does it work?",
    howEyebrow: "Three steps",
    howTitle: "How does it work?",
    howLead: "No account, no setup. Gather your details once, pick your design, download the PDF on your device.",
    noAccount: "No account required",
    localData: "Records stay on your device",
    sampleLabel: "Resume example",
    localCheck: "Local content check",
    sampleRole: "Software Engineer · Istanbul",
    sampleSummary: "PROFESSIONAL SUMMARY",
    sampleExperience: "EXPERIENCE",
    sampleEducation: "EDUCATION",
    sampleSkills: "SKILLS",
    footerNote: "Resume records saved in the app stay in your browser.",
    footerNavigation: "Footer navigation",
    myResumes: "My resumes",
    features: [
      { title: "Shape your content", body: "Answer short guided questions and fill only the sections you need; no field is required." },
      { title: "Edit while you preview", body: "Work on content and design beside the PDF preview, so the final result is never a surprise." },
      { title: "Download your PDF", body: "Create the PDF and run the ATS check in your browser; the app does not send them to its own servers." },
    ],
  },
} satisfies Record<Locale, {
  eyebrow: string;
  titleBefore: string;
  titleAccent: string;
  titleAfter: string;
  lead: string;
  start: string;
  importExisting: string;
  starting: string;
  startFailed: string;
  how: string;
  howEyebrow: string;
  howTitle: string;
  howLead: string;
  noAccount: string;
  localData: string;
  sampleLabel: string;
  localCheck: string;
  sampleRole: string;
  sampleSummary: string;
  sampleExperience: string;
  sampleEducation: string;
  sampleSkills: string;
  footerNote: string;
  footerNavigation: string;
  myResumes: string;
  features: Array<{ title: string; body: string }>;
}>;
