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
            {/* Hazır CV'si olan için ikinci kapı: dışarıdaki bir AI aracının çıktısını içe aktar. */}
            <button className="secondary-button large" type="button" onClick={() => setAiOpen(true)}>
              {text.aiImport}
            </button>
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
    lead: "İster sihirbazın sorularını yanıtlayarak sıfırdan başla, ister elindeki CV’yi ChatGPT ya da Claude gibi bir araçla içe aktar — bilgilerin bir profilde toplanır, her başvuruya ayrı CV türetirsin. Önizleme birebir PDF; uygulamadaki kayıtların bu cihazda tutulur.",
    start: "Sihirbazla CV oluştur",
    aiImport: "Hazır CV’ni içe aktar",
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
      { title: "Bilgini bir kez topla", body: "Sihirbazın sorularını yanıtlayarak sıfırdan yaz ya da elindeki CV’yi ChatGPT/Claude gibi bir araçla içe aktar; hepsi tek profilde toplanır, hiçbir alan zorunlu değil." },
      { title: "Şablonunu seç ve düzenle", body: "Editörde tasarımlar arasında geçiş yap, içeriğini kendi gözünle görerek son haline getir." },
      { title: "PDF’ini indir", body: "PDF’i ve ATS kontrolünü tarayıcında oluştur; uygulama bunları kendi sunucusuna göndermez." },
    ],
  },
  en: {
    eyebrow: "Open source · no account · on your device",
    titleBefore: "Keep control of your resume",
    titleAccent: "in your hands",
    titleAfter: ".",
    lead: "Start from scratch by answering the wizard's questions, or import your existing resume with a tool like ChatGPT or Claude — your information gathers into a profile, and you derive a separate CV for each application. The preview matches the PDF, and records saved in the app stay on this device.",
    start: "Build with the wizard",
    aiImport: "Import your existing resume",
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
      { title: "Gather your details once", body: "Answer the wizard's questions from scratch or import your resume with a tool like ChatGPT/Claude; it all gathers into one profile, and no field is required." },
      { title: "Pick a template and edit", body: "Switch between designs in the editor and finish your content while seeing it with your own eyes." },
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
  aiImport: string;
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
