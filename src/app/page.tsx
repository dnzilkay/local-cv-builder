"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { AiImportDialog } from "@/components/AiImportDialog";
import { createBlankDocument } from "@/lib/defaults";
import { loadAllDocuments, saveDocument } from "@/lib/db";
import { findReusableDraft } from "@/lib/drafts";
import { startFromAiImport } from "@/lib/onboarding";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import { startWizard } from "@/lib/wizard";
import type { Locale } from "@/types/resume";

export default function Home() {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>("tr");
  const [creating, setCreating] = useState(false);
  const [status, setStatus] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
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

  /**
   * Landing'in üçüncü kapısı: "hazır CV'n mi var?". AI çıktısı içe aktarılır, önce
   * profil oluşur, ondan ilk CV türetilir ve doğrudan editöre geçilir — dashboard'la
   * aynı `startFromAiImport` yolundan. Hata pencerede gösterilsin diye burada yutulmaz.
   */
  async function importFromAi(pasted: string) {
    const { cv } = await startFromAiImport(pasted, locale);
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
            {/* Hazır CV'si olan için üçüncü kapı: AI ile içe aktar. */}
            <button className="secondary-button large" type="button" onClick={() => setAiOpen(true)}>
              {text.aiImport}
            </button>
            {/* Sihirbaza girmeden tasarımlara bakmak isteyen için ikinci yol. */}
            <Link className="secondary-button large" href="/templates">{text.browseTemplates}</Link>
          </div>
          <a className="text-link" href="#how">{text.how} ↓</a>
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
      <section className="feature-strip" id="how">
        {text.features.map((feature, index) => (
          <div key={feature.title}><span>0{index + 1}</span><strong>{feature.title}</strong><p>{feature.body}</p></div>
        ))}
      </section>
      <footer className="landing-footer">
        <div>
          <strong>Local CV Builder</strong>
          <span>{text.footerNote}</span>
        </div>
        <nav aria-label={text.footerNavigation}>
          <Link href="/templates">{text.browseTemplates}</Link>
          <Link href="/builder">{text.myResumes}</Link>
          <a href="https://github.com/dnzilkay/local-cv-builder" rel="noreferrer" target="_blank">GitHub</a>
        </nav>
      </footer>
      {aiOpen && (
        <AiImportDialog locale={locale} onClose={() => setAiOpen(false)} onImport={importFromAi} />
      )}
    </main>
  );
}

const landingText = {
  tr: {
    eyebrow: "Açık kaynak · hesapsız · cihazında",
    titleBefore: "CV’nin kontrolü",
    titleAccent: "sende",
    titleAfter: " kalsın.",
    lead: "İster soruları yanıtlayarak sıfırdan başla, ister hazır CV’ni AI ile aktar — bilgilerin bir profilde toplanır, her başvuruya ayrı CV türetirsin. Önizleme birebir PDF; verilerin yalnızca bu cihazda kalır.",
    start: "Sihirbazla CV oluştur",
    aiImport: "Hazır CV’ni AI ile aktar",
    browseTemplates: "Şablonlara göz at",
    starting: "Hazırlanıyor…",
    startFailed: "CV taslağı oluşturulamadı. Lütfen tekrar dene.",
    how: "Nasıl çalışır?",
    noAccount: "Hesap gerekmez",
    localData: "Veriler cihazında",
    sampleLabel: "CV örneği",
    localCheck: "Yerel içerik kontrolü",
    sampleRole: "Yazılım Mühendisi · İstanbul",
    sampleSummary: "PROFESYONEL ÖZET",
    sampleExperience: "DENEYİM",
    sampleEducation: "EĞİTİM",
    sampleSkills: "YETKİNLİKLER",
    footerNote: "CV verilerin tarayıcından ayrılmaz.",
    footerNavigation: "Alt gezinme",
    myResumes: "CV’lerim",
    features: [
      { title: "Başla: yaz ya da aktar", body: "Soruları yanıtlayarak sıfırdan yaz ya da hazır CV’ni AI ile aktar; bilgilerin bir profilde toplanır, hiçbir alan zorunlu değil." },
      { title: "Tasarımını seç", body: "Şablonları kendi içeriğinle karşılaştır; sayfa sayısını seçmeden önce gör." },
      { title: "Kontrol et ve indir", body: "Editörde son dokunuşları yap; PDF’i cihazında oluşturup ATS okunabilirliğini doğrula." },
    ],
  },
  en: {
    eyebrow: "Open source · no account · on your device",
    titleBefore: "Keep control of your resume",
    titleAccent: "in your hands",
    titleAfter: ".",
    lead: "Start from scratch by answering guided questions, or import your existing resume with AI — your information gathers into a profile, and you derive a separate CV for each application. The preview matches the PDF, and your data stays on this device.",
    start: "Build with the wizard",
    aiImport: "Import your resume with AI",
    browseTemplates: "Browse templates",
    starting: "Preparing…",
    startFailed: "The resume draft could not be created. Please try again.",
    how: "How does it work?",
    noAccount: "No account required",
    localData: "Data stays on your device",
    sampleLabel: "Resume example",
    localCheck: "Local content check",
    sampleRole: "Software Engineer · Istanbul",
    sampleSummary: "PROFESSIONAL SUMMARY",
    sampleExperience: "EXPERIENCE",
    sampleEducation: "EDUCATION",
    sampleSkills: "SKILLS",
    footerNote: "Your resume data never leaves your browser.",
    footerNavigation: "Footer navigation",
    myResumes: "My resumes",
    features: [
      { title: "Start: write or import", body: "Answer guided questions from scratch or import your resume with AI; your information gathers into a profile, and no field is required." },
      { title: "Choose your design", body: "Compare templates with your own content and see the page count before deciding." },
      { title: "Check and download", body: "Make final edits, create the PDF on your device and verify its ATS readability." },
    ],
  },
} satisfies Record<Locale, {
  eyebrow: string;
  titleBefore: string;
  titleAccent: string;
  titleAfter: string;
  lead: string;
  start: string;
  aiImport: string;
  browseTemplates: string;
  starting: string;
  startFailed: string;
  how: string;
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
