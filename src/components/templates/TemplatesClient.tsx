"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import { createSampleDocument, duplicateDocument } from "@/lib/defaults";
import { listDocuments, getDocument, saveDocument, type DocumentSummary } from "@/lib/db";
import { applyTemplate } from "@/lib/packages";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import type { Locale, ResumeDocument, TemplatePackage } from "@/types/resume";

/** Kaynak belge listesinde örnek veriyi temsil eden seçenek. */
const SAMPLE = "sample";

export function TemplatesClient() {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>("tr");
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>(SAMPLE);
  const [activeDocument, setActiveDocument] = useState<ResumeDocument | null>(null);
  const [applying, setApplying] = useState(false);

  const text = templatesText[locale];

  useEffect(() => {
    queueMicrotask(() => {
      const preferred = getLocalePreference();
      setLocale(preferred);
      document.documentElement.lang = preferred;
    });
    void listDocuments().then(setDocuments);
  }, []);

  useEffect(() => {
    async function resolveDoc() {
      if (selectedDocId === SAMPLE) {
        setActiveDocument(createSampleDocument(locale));
        return;
      }
      const doc = await getDocument(selectedDocId);
      setActiveDocument(doc ?? createSampleDocument(locale));
    }
    void resolveDoc();
  }, [selectedDocId, locale]);

  function changeLocale(next: Locale) {
    setLocale(next);
    setLocalePreference(next);
    document.documentElement.lang = next;
  }

  /**
   * Şablonu her zaman yeni bir belgeye uygular. Kullanıcının önizleme için
   * seçtiği CV'yi burada değiştirmek beklenmedik bir veri kaybı olurdu: bu sayfa
   * denemek içindir, mevcut bir CV'ye uygulamak editörden yapılır.
   */
  async function startWithTemplate(template: TemplatePackage) {
    if (applying || !activeDocument) return;
    setApplying(true);
    try {
      const base = selectedDocId === SAMPLE ? activeDocument : duplicateDocument(activeDocument);
      const created = applyTemplate(base, template);
      await saveDocument(created);
      router.push(`/builder/${created.id}`);
    } finally {
      setApplying(false);
    }
  }

  return (
    <>
      <main className="dashboard-shell">
      <AppHeader locale={locale} onLocaleChange={changeLocale} />

      <section className="dashboard-hero">
        <div>
          <p className="eyebrow">{text.eyebrow}</p>
          <h1>{text.title}</h1>
          <p>{text.lead}</p>
        </div>
      </section>

      <section className="lab-controls">
        <label className="field">
          <span>{text.previewData}</span>
          <select value={selectedDocId} onChange={(event) => setSelectedDocId(event.target.value)}>
            <option value={SAMPLE}>{text.sampleData}</option>
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title}
                {doc.targetRole ? ` · ${doc.targetRole}` : ""}
              </option>
            ))}
          </select>
        </label>
        <p className="field-hint">{text.copyNote}</p>
      </section>

      <TemplateGallery
        locale={locale}
        sourceDocument={activeDocument ?? undefined}
        showPageCount
        actionLabel={applying ? text.opening : text.startWith}
        onApply={(template) => void startWithTemplate(template)}
      />
      </main>
      <AppFooter locale={locale} />
    </>
  );
}

const templatesText = {
  tr: {
    eyebrow: "Tasarımlar",
    title: "Şablonlar",
    lead: "Hepsini kendi CV verinle önizle. Seçtiğin şablon yeni bir belge olarak açılır.",
    previewData: "Önizleme verisi",
    sampleData: "Örnek CV verisi",
    copyNote: "Seçtiğin CV değişmez; şablon her zaman bir kopyaya uygulanır.",
    startWith: "Bu şablonla başla",
    opening: "Açılıyor…",
  },
  en: {
    eyebrow: "Designs",
    title: "Templates",
    lead: "Preview every layout with your own content. The one you pick opens as a new document.",
    previewData: "Preview data",
    sampleData: "Sample resume data",
    copyNote: "Your resume stays untouched; the template is always applied to a copy.",
    startWith: "Start with this template",
    opening: "Opening…",
  },
} satisfies Record<Locale, Record<string, string>>;
