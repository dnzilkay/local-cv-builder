"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  analyzeResumeText,
  extractResumeFileText,
  type ResumeImportAnalysis,
  type ResumeImportWarning,
} from "@/lib/resume-import";
import type { Locale, ResumeDocument } from "@/types/resume";

/**
 * Sunucusuz CV aktarımı: PDF/düz metin tarayıcıda okunur, kurallı ayrıştırma
 * sonucu kullanıcıya gösterilir ve ancak onaydan sonra profil + CV oluşturulur.
 * Dış servis, istem kopyalama veya model çıktısı yoktur.
 */
export function ResumeImportDialog({
  locale,
  onClose,
  onImport,
}: {
  locale: Locale;
  onClose: () => void;
  onImport: (document: ResumeDocument) => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const text = importText[locale];
  const [step, setStep] = useState<"source" | "review">("source");
  const [source, setSource] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [reading, setReading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const deferredSource = useDeferredValue(source);
  const parsed = useMemo(() => parseAnalysis(deferredSource, locale), [deferredSource, locale]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  async function readFile(file: File | undefined) {
    if (!file || reading || pending) return;
    setReading(true);
    setError("");
    try {
      const extracted = await extractResumeFileText(file, locale);
      setSource(extracted);
      setSourceLabel(file.name);
      setStep("review");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : text.readFailed);
    } finally {
      setReading(false);
    }
  }

  function review() {
    if (!source.trim()) {
      setError(text.empty);
      return;
    }
    if (parsed?.error) {
      setError(parsed.error);
      return;
    }
    setError("");
    setSourceLabel(text.pastedText);
    setStep("review");
  }

  async function submit() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      // Ertelenmiş önizleme bir tuş geriden gelebilir; kayıtta daima güncel metin
      // yeniden ayrıştırılır, böylece son düzeltme sessizce kaybolmaz.
      await onImport(analyzeResumeText(source, locale).document);
    } catch (caught) {
      setError(locale === "tr" && caught instanceof Error ? caught.message : text.importFailed);
      setPending(false);
    }
  }

  const analysis = parsed?.analysis ?? null;

  return (
    <dialog
      ref={dialogRef}
      className="variant-dialog resume-import-dialog"
      aria-labelledby="resume-import-title"
      aria-describedby="resume-import-description"
      onCancel={(event) => {
        if (pending || reading) event.preventDefault();
        else onClose();
      }}
    >
      <div className="variant-dialog-form">
        <div className="variant-dialog-heading">
          <div>
            <span>{text.eyebrow}</span>
            <h2 id="resume-import-title">{text.title}</h2>
          </div>
          <button type="button" className="icon-button" aria-label={text.close} onClick={onClose} disabled={pending || reading}>
            ×
          </button>
        </div>

        <ol className="import-stepper" aria-label={text.progress}>
          <li className={step === "source" ? "active" : "done"}>
            <b>{step === "source" ? "1" : "✓"}</b>
            {text.sourceStep}
          </li>
          <li className={step === "review" ? "active" : ""}>
            <b>2</b>
            {text.reviewStep}
          </li>
        </ol>

        {step === "source" ? (
          <div className="resume-import-step">
            <p id="resume-import-description" className="resume-import-lead">{text.sourceBody}</p>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              onChange={(event) => {
                void readFile(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
            <button type="button" className="resume-import-dropzone" onClick={() => fileInputRef.current?.click()} disabled={reading}>
              <strong>{reading ? text.reading : text.chooseFile}</strong>
              <span>{text.fileTypes}</span>
            </button>

            <div className="resume-import-divider"><span>{text.or}</span></div>

            <label className="field">
              <span>{text.pasteLabel}</span>
              <textarea
                rows={8}
                value={source}
                placeholder={text.pastePlaceholder}
                onChange={(event) => setSource(event.target.value)}
              />
            </label>

            {error && <p className="variant-dialog-error" role="alert">{error}</p>}
            <p className="variant-dialog-note">{text.privacy}</p>
            <div className="variant-dialog-actions">
              <button type="button" className="secondary-button" onClick={onClose}>{text.cancel}</button>
              <button type="button" className="primary-button" onClick={review} disabled={!source.trim() || reading}>
                {text.review}
              </button>
            </div>
          </div>
        ) : (
          <div className="resume-import-step">
            <p id="resume-import-description" className="resume-import-lead">
              {text.reviewBody} {sourceLabel && <strong>{sourceLabel}</strong>}
            </p>

            {analysis && <ImportSummary analysis={analysis} locale={locale} />}

            <label className="field">
              <span>{text.extractedText}</span>
              <textarea
                className="resume-import-source"
                rows={9}
                value={source}
                onChange={(event) => setSource(event.target.value)}
              />
              <small>{text.editHint}</small>
            </label>

            {parsed?.error && <p className="variant-dialog-error" role="alert">{parsed.error}</p>}
            {error && <p className="variant-dialog-error" role="alert">{error}</p>}
            <p className="variant-dialog-note">{text.reviewNote}</p>
            <div className="variant-dialog-actions">
              <button type="button" className="secondary-button" onClick={() => setStep("source")} disabled={pending}>
                {text.back}
              </button>
              <button type="button" className="primary-button" onClick={() => void submit()} disabled={!analysis || pending}>
                {pending ? text.importing : text.import}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}

function ImportSummary({ analysis, locale }: { analysis: ResumeImportAnalysis; locale: Locale }) {
  const text = importText[locale];
  return (
    <div className="resume-import-summary">
      <dl>
        <div><dt>{text.detectedName}</dt><dd>{analysis.document.header.fullName || text.notFound}</dd></div>
        <div><dt>{text.sections}</dt><dd>{analysis.sectionTitles.length}</dd></div>
        <div><dt>{text.contacts}</dt><dd>{analysis.contactCount}</dd></div>
        <div><dt>{text.lines}</dt><dd>{analysis.lineCount}</dd></div>
      </dl>
      <div className="resume-import-sections" aria-label={text.detectedSections}>
        {analysis.sectionTitles.map((title, index) => <span key={`${title}-${index}`}>{title}</span>)}
      </div>
      <ul className="resume-import-warnings">
        {analysis.warnings.map((warning) => <li key={warning}>{warningText[locale][warning]}</li>)}
      </ul>
    </div>
  );
}

function parseAnalysis(source: string, locale: Locale): { analysis?: ResumeImportAnalysis; error?: string } | null {
  if (!source.trim()) return null;
  try {
    return { analysis: analyzeResumeText(source, locale) };
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : importText[locale].readFailed };
  }
}

const warningText: Record<Locale, Record<ResumeImportWarning, string>> = {
  tr: {
    name: "Ad soyad güvenle algılanamadı; editörde ekleyebilirsin.",
    contact: "İletişim bilgisi algılanamadı.",
    sections: "Standart bölüm başlıkları bulunamadı; metin tek parça olarak korunacak.",
    review: "Aktarımdan sonra tarihleri ve bölüm eşleşmelerini editörde kontrol et.",
  },
  en: {
    name: "A full name could not be detected reliably; you can add it in the editor.",
    contact: "No contact details were detected.",
    sections: "No standard section headings were found; the text will be preserved as one block.",
    review: "Review dates and section matches in the editor after importing.",
  },
};

const importText = {
  tr: {
    eyebrow: "Yerel CV aktarımı",
    title: "Mevcut CV’ni getir",
    close: "Pencereyi kapat",
    progress: "Aktarım ilerlemesi",
    sourceStep: "İçeriği getir",
    reviewStep: "Kontrol et",
    sourceBody: "PDF veya düz metin seç. İçerik bu tarayıcıda okunur; başka bir servise gönderilmez.",
    chooseFile: "PDF veya metin dosyası seç",
    fileTypes: "PDF, TXT veya Markdown · en fazla 20 MB",
    reading: "Dosya okunuyor…",
    or: "veya",
    pasteLabel: "CV metnini yapıştır",
    pastePlaceholder: "Ad soyad, iletişim bilgileri ve CV bölümlerini buraya yapıştır…",
    privacy: "Ayrıştırma tamamen bu cihazda, belirli kurallarla yapılır. Sistem bilgi üretmez veya içeriğini bir yapay zekâ servisine göndermez.",
    review: "İçeriği incele",
    cancel: "Vazgeç",
    reviewBody: "Bulabildiğimiz bilgileri aşağıda özetledik.",
    extractedText: "Okunan metin",
    editHint: "Hatalı veya gereksiz satırları şimdi düzeltebilirsin; özet anında güncellenir.",
    reviewNote: "Yazı tipi ve sayfa tasarımı aktarılmaz. İçerik düzenlenebilir bir CV’ye dönüştürülür.",
    back: "← Geri",
    import: "CV’yi oluştur",
    importing: "Oluşturuluyor…",
    importFailed: "CV oluşturulamadı.",
    readFailed: "Dosya okunamadı.",
    empty: "Önce bir dosya seç veya CV metnini yapıştır.",
    pastedText: "Yapıştırılan metin",
    detectedName: "Ad soyad",
    sections: "Bölüm",
    contacts: "İletişim",
    lines: "Satır",
    detectedSections: "Algılanan bölümler",
    notFound: "Bulunamadı",
  },
  en: {
    eyebrow: "Local resume import",
    title: "Bring in your existing resume",
    close: "Close dialog",
    progress: "Import progress",
    sourceStep: "Add content",
    reviewStep: "Review",
    sourceBody: "Choose a PDF or plain-text file. It is read in this browser and is not sent to another service.",
    chooseFile: "Choose a PDF or text file",
    fileTypes: "PDF, TXT, or Markdown · up to 20 MB",
    reading: "Reading file…",
    or: "or",
    pasteLabel: "Paste resume text",
    pastePlaceholder: "Paste your name, contact details, and resume sections here…",
    privacy: "Parsing happens entirely on this device using explicit rules. The system does not generate information or send your content to an AI service.",
    review: "Review content",
    cancel: "Cancel",
    reviewBody: "Here is what we could identify.",
    extractedText: "Extracted text",
    editHint: "Fix incorrect or unnecessary lines now; the summary updates immediately.",
    reviewNote: "Fonts and page design are not imported. The content becomes an editable resume.",
    back: "← Back",
    import: "Create resume",
    importing: "Creating…",
    importFailed: "The resume could not be created.",
    readFailed: "The file could not be read.",
    empty: "Choose a file or paste resume text first.",
    pastedText: "Pasted text",
    detectedName: "Full name",
    sections: "Sections",
    contacts: "Contacts",
    lines: "Lines",
    detectedSections: "Detected sections",
    notFound: "Not found",
  },
} satisfies Record<Locale, Record<string, string>>;
