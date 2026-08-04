"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import { DocumentLightbox } from "@/components/preview/DocumentLightbox";
import { DocumentThumbnail } from "@/components/preview/DocumentThumbnail";
import { VariantDialog, type VariantDetails } from "@/components/VariantDialog";
import { createBlankDocument, createDocumentVariant, createSampleDocument, duplicateDocument } from "@/lib/defaults";
import {
  createBackupFilename,
  exportResumeBackup,
  importResumeBackup,
  MAX_BACKUP_BYTES,
} from "@/lib/backup";
import {
  clearAllLocalData,
  deleteDocument,
  getDocument,
  listDocuments,
  saveDocument,
  type DocumentSummary,
} from "@/lib/db";
import { emptyDraftIds, findReusableDraft } from "@/lib/drafts";
import { applyTemplate, downloadBytes } from "@/lib/packages";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import { startWizard } from "@/lib/wizard";
import {
  createJsonResumeFilename,
  exportJsonResume,
  importJsonResume,
  MAX_JSON_RESUME_BYTES,
} from "@/lib/json-resume";
import type { Locale, ResumeDocument, TemplatePackage } from "@/types/resume";

export function BuilderDashboard() {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [locale, setLocale] = useState<Locale>("tr");
  const [status, setStatus] = useState("");
  const [creatingWizard, setCreatingWizard] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);
  const jsonResumeInputRef = useRef<HTMLInputElement>(null);
  /**
   * Yeni belgede başlangıç içeriği. Şablon seçimiyle dik bir tercih olduğu için
   * ayrı bir kart değil, galerinin üstünde tek bir anahtar olarak sunulur.
   */
  const [withSample, setWithSample] = useState(true);
  /** Listedeki küçük görüntüler için yüklenen tam belgeler. */
  const [loaded, setLoaded] = useState<Record<string, ResumeDocument>>({});
  const [preview, setPreview] = useState<ResumeDocument | null>(null);
  const [variantSource, setVariantSource] = useState<ResumeDocument | null>(null);
  const text = dashboardText[locale];
  /** Hiç doldurulmadan bırakılmış sihirbaz taslakları; listeyi gereksiz şişirirler. */
  const emptyDraftCount = emptyDraftIds(Object.values(loaded)).length;

  useEffect(() => {
    queueMicrotask(() => {
      const preferred = getLocalePreference();
      setLocale(preferred);
      document.documentElement.lang = preferred;
    });
    void refresh();
  }, []);

  /**
   * Liste özetleri ile birlikte belgelerin kendisi de yüklenir; küçük görüntüler
   * gerçek belgeden çizildiği için özet tek başına yetmez.
   */
  async function refresh() {
    const summaries = await listDocuments();
    setDocuments(summaries);
    if (summaries.length === 0) setTemplatesOpen(true);
    const entries = await Promise.all(
      summaries
        .filter((summary) => !summary.broken)
        .map(async (summary) => [summary.id, await getDocument(summary.id)] as const),
    );
    setLoaded(
      Object.fromEntries(entries.filter((entry): entry is [string, ResumeDocument] => Boolean(entry[1]))),
    );
  }

  async function createFromTemplate(template: TemplatePackage) {
    // Belge adı belgenin kendisini anlatmalı, hangi şablonla kurulduğunu değil;
    // şablon adı zaten Tasarım sekmesinde görünür.
    const base = withSample ? createSampleDocument(locale) : createBlankDocument(locale);
    const document = applyTemplate(base, template);
    await saveDocument(document);
    router.push(`/builder/${document.id}`);
  }

  async function createWithWizard() {
    if (creatingWizard) return;
    setCreatingWizard(true);
    setStatus("");
    try {
      // Yarım bırakılmış boş bir taslak varsa yeni kayıt açmak yerine ona dönülür;
      // birikmenin asıl kaynağı her başlatmada yeni belge oluşturmaktı.
      const reusable = findReusableDraft(Object.values(loaded));
      const document = reusable ?? (await saveDocument(startWizard(createBlankDocument(locale))));
      router.push(`/builder/wizard/${document.id}`);
    } catch (error) {
      setStatus(locale === "tr" && error instanceof Error ? error.message : text.wizardCreateFailed);
      setCreatingWizard(false);
    }
  }

  function documentRoute(document: ResumeDocument) {
    return document.wizard && !document.wizard.completed
      ? `/builder/wizard/${document.id}`
      : `/builder/${document.id}`;
  }

  function wizardDraftStep(id: string) {
    const wizard = loaded[id]?.wizard;
    return wizard && !wizard.completed ? wizard.step + 1 : null;
  }

  async function duplicate(summary: DocumentSummary) {
    const source = await getDocument(summary.id);
    if (!source) {
      setStatus(text.unreadableDuplicate);
      return;
    }
    await saveDocument(duplicateDocument(source));
    await refresh();
  }

  async function openVariant(summary: DocumentSummary) {
    const source = loaded[summary.id] ?? await getDocument(summary.id);
    if (!source) {
      setStatus(text.unreadableVariant);
      return;
    }
    setVariantSource(source);
  }

  async function createVariant(details: VariantDetails) {
    if (!variantSource) return;
    const variant = createDocumentVariant(variantSource, details);
    await saveDocument(variant);
    setVariantSource(null);
    router.push(`/builder/${variant.id}`);
  }

  async function backupOne(summary: DocumentSummary) {
    const source = await getDocument(summary.id);
    if (!source) {
      setStatus(text.unreadableBackup);
      return;
    }
    try {
      downloadBytes(exportResumeBackup([source]), createBackupFilename(source.title), "application/json");
      setStatus(text.backupDownloaded(source.title));
    } catch (error) {
      setStatus(locale === "tr" && error instanceof Error ? error.message : text.backupFailed);
    }
  }

  async function backupAll() {
    try {
      const sources = await Promise.all(
        documents.filter((document) => !document.broken).map((document) => getDocument(document.id)),
      );
      const readable = sources.filter((document): document is ResumeDocument => Boolean(document));
      downloadBytes(exportResumeBackup(readable), createBackupFilename(), "application/json");
      setStatus(text.allBackedUp(readable.length));
    } catch (error) {
      setStatus(locale === "tr" && error instanceof Error ? error.message : text.allBackupFailed);
    }
  }

  async function restoreBackup(file: File) {
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error(text.backupTooLarge);
      const restored = importResumeBackup(new Uint8Array(await file.arrayBuffer()));
      await Promise.all(restored.map((document) => saveDocument(document)));
      await refresh();
      setStatus(text.restored(restored.length));
    } catch (error) {
      setStatus(locale === "tr" && error instanceof Error ? error.message : text.restoreFailed);
    }
  }

  async function restoreJsonResume(file: File) {
    try {
      if (file.size > MAX_JSON_RESUME_BYTES) throw new Error(text.jsonResumeTooLarge);
      const restored = importJsonResume(new Uint8Array(await file.arrayBuffer()), locale);
      await saveDocument(restored);
      await refresh();
      setStatus(text.jsonResumeImported(restored.title));
    } catch (error) {
      setStatus(locale === "tr" && error instanceof Error ? error.message : text.jsonResumeImportFailed);
    }
  }

  async function downloadJsonResume(summary: DocumentSummary) {
    const source = await getDocument(summary.id);
    if (!source) {
      setStatus(text.unreadableJsonResume);
      return;
    }
    try {
      downloadBytes(exportJsonResume(source), createJsonResumeFilename(source.title), "application/json");
      setStatus(text.jsonResumeDownloaded(source.title));
    } catch (error) {
      setStatus(locale === "tr" && error instanceof Error ? error.message : text.jsonResumeExportFailed);
    }
  }

  async function remove(document: DocumentSummary) {
    if (!window.confirm(text.confirmDelete(document.title))) return;
    await deleteDocument(document.id);
    await refresh();
  }

  /** Hiç doldurulmamış sihirbaz taslaklarını siler. */
  async function clearEmptyDrafts() {
    const ids = emptyDraftIds(Object.values(loaded));
    if (ids.length === 0) return;
    if (!window.confirm(text.confirmClearDrafts(ids.length))) return;
    await Promise.all(ids.map((id) => deleteDocument(id)));
    await refresh();
    setStatus(text.draftsCleared(ids.length));
  }

  async function clearAll() {
    if (
      !window.confirm(
        text.confirmDeleteAll(documents.length),
      )
    ) {
      return;
    }
    await clearAllLocalData();
    await refresh();
    setStatus(text.allDeleted);
  }

  function changeLocale(next: Locale) {
    setLocale(next);
    setLocalePreference(next);
    document.documentElement.lang = next;
  }

  return (
    <main className="dashboard-shell">
      <AppHeader compact locale={locale} onLocaleChange={changeLocale} />
      <section className="dashboard-hero">
        <div>
          <p className="eyebrow">{text.localOnly}</p>
          <h1>{text.resumes}</h1>
          <p>{text.localDescription}</p>
        </div>
      </section>

      <section className="wizard-start-card" aria-label={text.wizardTitle}>
        <div>
          <p className="eyebrow">{text.recommended}</p>
          <h2>{text.wizardTitle}</h2>
          <p>{text.wizardHint}</p>
        </div>
        <button type="button" className="primary-button" onClick={() => void createWithWizard()} disabled={creatingWizard}>
          {creatingWizard ? text.wizardCreating : text.wizardStart}
        </button>
      </section>

      <section className="start-section" aria-label={text.createNew}>
        <div className="start-bar">
          <div>
            <h2>{text.chooseTemplate}</h2>
            <p>{text.templateHint}</p>
          </div>
          <div className="start-options">
            {templatesOpen && (
              <label className="switch-label">
                <input
                  type="checkbox"
                  checked={withSample}
                  onChange={(event) => setWithSample(event.target.checked)}
                />
                {text.useSample}
              </label>
            )}
            <button
              type="button"
              className="secondary-button template-section-toggle"
              aria-expanded={templatesOpen}
              onClick={() => setTemplatesOpen((current) => !current)}
            >
              {templatesOpen ? text.hideTemplates : text.showTemplates}
            </button>
          </div>
        </div>

        {templatesOpen && (
          <TemplateGallery
            locale={locale}
            actionLabel={text.startWithTemplate}
            onApply={(template) => void createFromTemplate(template)}
          />
        )}
      </section>

      {status && <p className="inline-status" role="status" aria-live="polite">{status}</p>}

      <section className="documents-section">
        <div className="section-title-row">
            <h2>{text.localDocuments}</h2>
          <div className="section-title-actions">
            <span>{text.documentCount(documents.length)}</span>
            {emptyDraftCount > 0 && (
              <button type="button" className="small-button" onClick={() => void clearEmptyDrafts()}>
                {text.clearDrafts(emptyDraftCount)}
              </button>
            )}
            <input
              ref={importInputRef}
              type="file"
              className="sr-only"
              accept=".json,application/json"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void restoreBackup(file);
                event.currentTarget.value = "";
              }}
            />
            <button type="button" className="small-button" onClick={() => importInputRef.current?.click()}>
              {text.restoreBackup}
            </button>
            <input
              ref={jsonResumeInputRef}
              type="file"
              className="sr-only"
              accept=".json,application/json"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void restoreJsonResume(file);
                event.currentTarget.value = "";
              }}
            />
            <button type="button" className="small-button" onClick={() => jsonResumeInputRef.current?.click()}>
              {text.importJsonResume}
            </button>
            {documents.some((document) => !document.broken) && (
              <button type="button" className="small-button" onClick={() => void backupAll()}>
                {text.backupAll}
              </button>
            )}
            {documents.length > 0 && (
              <button type="button" className="danger-text small-button" onClick={() => void clearAll()}>
                {text.deleteAll}
              </button>
            )}
          </div>
        </div>
        {documents.length === 0 ? (
          <div className="empty-state">
            <strong>{text.noResumes}</strong>
            <p>{text.noResumesHint}</p>
          </div>
        ) : (
          <div className="document-list">
            {documents.map((document) => (
              <article className="document-row" key={document.id}>
                {loaded[document.id] ? (
                  <button
                    type="button"
                    className="document-thumb-button"
                    onClick={() => setPreview(loaded[document.id])}
                    aria-label={text.enlargePreview(document.title)}
                  >
                    <DocumentThumbnail document={loaded[document.id]} width={54} heightRatio={0.9} />
                  </button>
                ) : (
                  <span className="document-monogram">
                    {document.title.slice(0, 2).toLocaleUpperCase("tr") || "CV"}
                  </span>
                )}
                <button
                  className="document-main"
                  onClick={() => {
                    const source = loaded[document.id];
                    router.push(source ? documentRoute(source) : `/builder/${document.id}`);
                  }}
                >
                  <span>
                    <strong>{document.title}</strong>
                    <small>
                      {document.broken
                        ? text.brokenDocument
                        : wizardDraftStep(document.id) !== null
                          ? `${text.wizardDraft(wizardDraftStep(document.id) ?? 1)} · ${document.locale.toUpperCase()}`
                          : `${document.targetRole || text.noTargetRole} · ${text.blockCount(document.blockCount)} · ${document.locale.toUpperCase()}`}
                    </small>
                  </span>
                </button>
                <time>{new Date(document.updatedAt).toLocaleDateString(locale === "tr" ? "tr-TR" : "en-US")}</time>
                <details className="row-action-menu">
                  <summary aria-label={text.documentActions(document.title)}>•••</summary>
                  <div className="row-actions">
                    <button
                      disabled={document.broken}
                      title={document.broken ? text.unreadableCannotBackup : undefined}
                      onClick={() => void backupOne(document)}
                    >
                      {text.backup}
                    </button>
                    <button
                      disabled={document.broken}
                      title={document.broken ? text.unreadableCannotExport : text.exportJsonResumeHint}
                      onClick={() => void downloadJsonResume(document)}
                    >
                      {text.jsonResume}
                    </button>
                    <button onClick={() => void duplicate(document)}>{text.duplicate}</button>
                    <button disabled={document.broken} onClick={() => void openVariant(document)}>
                      {text.tailorToJob}
                    </button>
                    <button className="danger-text" onClick={() => void remove(document)}>
                      {text.delete}
                    </button>
                  </div>
                </details>
              </article>
            ))}
          </div>
        )}
      </section>

      {preview && (
        <DocumentLightbox
          document={preview}
          title={preview.title}
          subtitle={text.blockCount(preview.blocks.filter((block) => block.visible).length)}
          actionLabel={preview.wizard && !preview.wizard.completed ? text.wizardContinue : text.edit}
          onClose={() => setPreview(null)}
          onAction={() => router.push(documentRoute(preview))}
        />
      )}

      {variantSource && (
        <VariantDialog
          source={variantSource}
          locale={locale}
          onClose={() => setVariantSource(null)}
          onCreate={createVariant}
        />
      )}
    </main>
  );
}

const dashboardText = {
  tr: {
    unreadableDuplicate: "Bu belge okunamadı, çoğaltılamadı.", unreadableVariant: "Bu belge okunamadı, ilana özel kopya oluşturulamadı.", unreadableBackup: "Bu belge okunamadı, yedeklenemedi.", unreadableJsonResume: "Bu belge okunamadı, JSON Resume olarak dışa aktarılamadı.",
    backupDownloaded: (title: string) => `“${title}” JSON yedeği indirildi.`, backupFailed: "CV yedeklenemedi.",
    allBackedUp: (count: number) => `${count} CV tek JSON yedeğinde indirildi.`, allBackupFailed: "CV’ler yedeklenemedi.",
    backupTooLarge: "JSON yedeği 50 MB boyut sınırını aşıyor.", restored: (count: number) => `${count} CV geri yüklendi; mevcut belgelerin üzerine yazılmadı.`, restoreFailed: "Yedek geri yüklenemedi.", jsonResumeTooLarge: "JSON Resume dosyası 50 MB boyut sınırını aşıyor.", jsonResumeImported: (title: string) => `“${title}” JSON Resume dosyasından içe aktarıldı.`, jsonResumeImportFailed: "JSON Resume dosyası içe aktarılamadı.", jsonResumeDownloaded: (title: string) => `“${title}” JSON Resume olarak indirildi.`, jsonResumeExportFailed: "CV, JSON Resume olarak dışa aktarılamadı.",
    confirmDelete: (title: string) => `“${title}” silinsin mi? Bu işlem geri alınamaz.`, confirmDeleteAll: (count: number) => `${count} belgenin tamamı bu cihazdan silinecek. Bu işlem geri alınamaz. Devam edilsin mi?`, allDeleted: "Bütün yerel belgeler silindi.",
    localOnly: "Yalnızca bu cihazda", resumes: "CV’lerin", localDescription: "Hesap yok, sunucu yok. Belgelerin yalnızca bu tarayıcıda kalır.", languageSelection: "Dil seçimi", createNew: "Yeni CV oluştur",
    recommended: "Önerilen başlangıç", wizardTitle: "Sorularla CV’ni oluştur", wizardHint: "Önce içeriğini birlikte ortaya çıkaralım; tasarımı en sonda kendi bilgilerinle seç.", wizardStart: "Sihirbazı başlat", wizardCreating: "Hazırlanıyor…", wizardCreateFailed: "Sihirbaz taslağı oluşturulamadı.", wizardDraft: (step: number) => `Sihirbaz taslağı · Adım ${step}`, wizardContinue: "Sihirbaza devam et",
    chooseTemplate: "Alternatif: şablonla başla", templateHint: "Doğrudan editöre geçmek istiyorsan bir tasarım seç.", useSample: "Örnek içerikle doldur", showTemplates: "Şablonları göster", hideTemplates: "Şablonları gizle", startWithTemplate: "Bu şablonla başla",
    localDocuments: "Yerel belgeler", documentCount: (count: number) => `${count} belge`,
    clearDrafts: (count: number) => `${count} boş taslağı temizle`,
    confirmClearDrafts: (count: number) => `Hiç doldurulmamış ${count} taslak silinecek. Devam edilsin mi?`,
    draftsCleared: (count: number) => `${count} boş taslak silindi.`, restoreBackup: "Yedeği yükle", importJsonResume: "JSON Resume içe aktar", backupAll: "Tümünü yedekle", deleteAll: "Tümünü sil",
    noResumes: "Henüz CV yok.", noResumesHint: "Sihirbazla ilk CV’ni oluşturabilir veya alternatif olarak bir şablon seçebilirsin.", enlargePreview: (title: string) => `${title} önizlemesini büyüt`, documentActions: (title: string) => `${title} belge işlemleri`, brokenDocument: "Bu belge güncel biçime taşınamadı", noTargetRole: "Hedef pozisyon belirtilmedi", blockCount: (count: number) => `${count} bölüm`, unreadableCannotBackup: "Okunamayan belge yedeklenemez", unreadableCannotExport: "Okunamayan belge dışa aktarılamaz", exportJsonResumeHint: "Standart JSON Resume dosyasını indir", backup: "Yedekle", jsonResume: "JSON Resume", duplicate: "Çoğalt", tailorToJob: "İlana uyarla", delete: "Sil", edit: "Düzenle",
  },
  en: {
    unreadableDuplicate: "This document could not be read or duplicated.", unreadableVariant: "This document could not be read or tailored to a job posting.", unreadableBackup: "This document could not be read or backed up.", unreadableJsonResume: "This document could not be read or exported as JSON Resume.",
    backupDownloaded: (title: string) => `Downloaded a JSON backup of “${title}”.`, backupFailed: "The resume could not be backed up.",
    allBackedUp: (count: number) => `Downloaded ${count} resumes in one JSON backup.`, allBackupFailed: "The resumes could not be backed up.",
    backupTooLarge: "The JSON backup exceeds the 50 MB limit.", restored: (count: number) => `Restored ${count} resumes without overwriting existing documents.`, restoreFailed: "The backup could not be restored.", jsonResumeTooLarge: "The JSON Resume file exceeds the 50 MB limit.", jsonResumeImported: (title: string) => `Imported “${title}” from JSON Resume.`, jsonResumeImportFailed: "The JSON Resume file could not be imported.", jsonResumeDownloaded: (title: string) => `Downloaded “${title}” as JSON Resume.`, jsonResumeExportFailed: "The resume could not be exported as JSON Resume.",
    confirmDelete: (title: string) => `Delete “${title}”? This cannot be undone.`, confirmDeleteAll: (count: number) => `Delete all ${count} documents from this device? This cannot be undone.`, allDeleted: "All local documents were deleted.",
    localOnly: "Only on this device", resumes: "Your resumes", localDescription: "No account, no server. Documents stay in your browser's IndexedDB.", languageSelection: "Language selection", createNew: "Create a new resume",
    recommended: "Recommended start", wizardTitle: "Build your resume with guided questions", wizardHint: "Shape the content first, then choose a design using your own information.", wizardStart: "Start the wizard", wizardCreating: "Preparing…", wizardCreateFailed: "The wizard draft could not be created.", wizardDraft: (step: number) => `Wizard draft · Step ${step}`, wizardContinue: "Continue wizard",
    chooseTemplate: "Alternative: start with a template", templateHint: "Choose a design if you want to go straight to the editor.", useSample: "Fill with sample content", showTemplates: "Show templates", hideTemplates: "Hide templates", startWithTemplate: "Start with this template",
    localDocuments: "Local documents", documentCount: (count: number) => `${count} document${count === 1 ? "" : "s"}`,
    clearDrafts: (count: number) => `Clear ${count} empty draft${count === 1 ? "" : "s"}`,
    confirmClearDrafts: (count: number) => `${count} draft${count === 1 ? "" : "s"} you never filled in will be deleted. Continue?`,
    draftsCleared: (count: number) => `Deleted ${count} empty draft${count === 1 ? "" : "s"}.`, restoreBackup: "Restore backup", importJsonResume: "Import JSON Resume", backupAll: "Back up all", deleteAll: "Delete all",
    noResumes: "No resumes yet.", noResumesHint: "Build your first resume with the wizard or choose a template as an alternative.", enlargePreview: (title: string) => `Enlarge preview of ${title}`, documentActions: (title: string) => `Actions for ${title}`, brokenDocument: "This document could not be migrated", noTargetRole: "No target role", blockCount: (count: number) => `${count} section${count === 1 ? "" : "s"}`, unreadableCannotBackup: "An unreadable document cannot be backed up", unreadableCannotExport: "An unreadable document cannot be exported", exportJsonResumeHint: "Download the standard JSON Resume file", backup: "Back up", jsonResume: "JSON Resume", duplicate: "Duplicate", tailorToJob: "Tailor to job", delete: "Delete", edit: "Edit",
  },
} as const;
