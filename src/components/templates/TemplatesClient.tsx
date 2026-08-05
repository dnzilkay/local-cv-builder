"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import { createSampleDocument, duplicateDocument } from "@/lib/defaults";
import { listDocuments, getDocument, saveDocument, type DocumentSummary } from "@/lib/db";
import { applyTemplate } from "@/lib/packages";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import { experimentalTemplates } from "@/lib/templates/presets";
import type { Locale, ResumeDocument, TemplatePackage } from "@/types/resume";

/** Kaynak belge listesinde örnek veriyi temsil eden seçenek. */
const SAMPLE = "sample";

export function TemplateLabClient() {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>("tr");
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>(SAMPLE);
  const [activeDocument, setActiveDocument] = useState<ResumeDocument | null>(null);
  const [applying, setApplying] = useState(false);

  const tr = locale === "tr";
  const templates = useMemo(() => experimentalTemplates(locale), [locale]);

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
   * seçtiği CV'yi burada değiştirmek beklenmedik bir veri kaybı olurdu:
   * laboratuvar denemek içindir, mevcut CV'ye uygulamak editörden yapılır.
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
    <main className="dashboard-shell">
      <AppHeader locale={locale} onLocaleChange={changeLocale} />

      <section className="dashboard-hero">
        <div>
          <p className="eyebrow">{tr ? "Laboratuvar" : "Template Lab"}</p>
          <h1>{tr ? "Deneysel şablonlar" : "Experimental templates"}</h1>
          <p>
            {tr
              ? "Yeni yerleşim denemeleri. Kendi CV verinle önizle; seçtiğin şablon yeni bir belge olarak açılır."
              : "New layout experiments. Preview them with your own content; the template you pick opens as a new document."}
          </p>
        </div>
      </section>

      <section className="lab-controls">
        <label className="field">
          <span>{tr ? "Önizleme verisi" : "Preview data"}</span>
          <select value={selectedDocId} onChange={(event) => setSelectedDocId(event.target.value)}>
            <option value={SAMPLE}>{tr ? "Örnek CV verisi" : "Sample resume data"}</option>
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title}
                {doc.targetRole ? ` · ${doc.targetRole}` : ""}
              </option>
            ))}
          </select>
        </label>
        <p className="field-hint">
          {tr
            ? "Seçtiğin CV değişmez; şablon her zaman bir kopyaya uygulanır."
            : "Your resume stays untouched; the template is always applied to a copy."}
        </p>
      </section>

      <TemplateGallery
        locale={locale}
        templates={templates}
        sourceDocument={activeDocument ?? undefined}
        showPageCount
        actionLabel={applying ? (tr ? "Açılıyor…" : "Opening…") : tr ? "Bu şablonla başla" : "Start with this template"}
        onApply={(template) => void startWithTemplate(template)}
      />
    </main>
  );
}
