"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import { DocumentLightbox } from "@/components/preview/DocumentLightbox";
import { DocumentThumbnail } from "@/components/preview/DocumentThumbnail";
import { VariantDialog, type VariantDetails } from "@/components/VariantDialog";
import {
  createBlankDocument,
  createDocumentVariant,
  createSampleDocument,
  documentToProfile,
  duplicateDocument,
  profileToDocument,
} from "@/lib/defaults";
import {
  createBackupFilename,
  exportResumeBackup,
  importResumeBackup,
  MAX_BACKUP_BYTES,
} from "@/lib/backup";
import {
  clearAllLocalData,
  deleteDocument,
  deleteProfile,
  getDocument,
  listDocuments,
  listProfiles,
  saveDocument,
  saveProfile,
  type DocumentSummary,
} from "@/lib/db";
import { emptyDraftIds, findReusableDraft } from "@/lib/drafts";
import { startFromAiImport } from "@/lib/onboarding";
import { applyTemplate, downloadBytes } from "@/lib/packages";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import { startWizard } from "@/lib/wizard";
import {
  createJsonResumeFilename,
  exportJsonResume,
  importJsonResume,
  MAX_JSON_RESUME_BYTES,
} from "@/lib/json-resume";
import { AiImportDialog } from "@/components/AiImportDialog";
import type { Locale, ProfileRecord, ResumeDocument, TemplatePackage } from "@/types/resume";

export function BuilderDashboard() {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [locale, setLocale] = useState<Locale>("tr");
  const [status, setStatus] = useState("");
  const [creatingWizard, setCreatingWizard] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [profiles, setProfiles] = useState<ProfileRecord[]>([]);
  const [aiImportOpen, setAiImportOpen] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);
  const jsonResumeInputRef = useRef<HTMLInputElement>(null);
  const profileImportInputRef = useRef<HTMLInputElement>(null);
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
   * Yerleşik `<details>` menüleri dışarı tıklamayla kapanmaz. Bir menünün kendi
   * özetine tıklanması dışında herhangi bir yere (boşluğa ya da bir eylem düğmesine)
   * tıklandığında açık satır menülerini kapatırız; böylece aynı anda birden fazla
   * menü açık kalmaz ve bir eylem seçildikten sonra menü kendiliğinden kapanır.
   */
  useEffect(() => {
    function closeRowMenus(event: MouseEvent) {
      const target = event.target as Node;
      document.querySelectorAll<HTMLDetailsElement>("details.row-action-menu[open]").forEach((menu) => {
        if (menu.querySelector("summary")?.contains(target)) return;
        menu.open = false;
      });
    }
    document.addEventListener("click", closeRowMenus);
    return () => document.removeEventListener("click", closeRowMenus);
  }, []);

  /**
   * Liste özetleri ile birlikte belgelerin kendisi de yüklenir; küçük görüntüler
   * gerçek belgeden çizildiği için özet tek başına yetmez.
   */
  async function refresh() {
    const summaries = await listDocuments();
    setDocuments(summaries);
    setProfiles(await listProfiles());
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

  /**
   * AI aracından yapıştırılan JSON'u içe aktarır. Hata mesajını pencerede
   * gösterebilmek için burada yutulmaz; `AiImportDialog` yakalayıp gösterir.
   * Başarılıysa pencere kapatılır.
   */
  async function importFromAi(pasted: string) {
    // "Her yol profile akar": içerik önce kanonik profile yazılır, ilk CV ondan
    // türetilir ve kullanıcı doğrudan gerçek bir CV ile editöre iner.
    const { cv } = await startFromAiImport(pasted, locale);
    setAiImportOpen(false);
    router.push(`/builder/${cv.id}`);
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

  /** Bir CV'nin bilgilerini tekrar kullanılabilir bir profile kopyalar. */
  async function saveAsProfile(summary: DocumentSummary) {
    const source = await getDocument(summary.id);
    if (!source) {
      setStatus(text.unreadableProfile);
      return;
    }
    const name = window.prompt(text.profileNamePrompt, source.title)?.trim();
    if (!name) return;
    const profile = await saveProfile(documentToProfile(source, name));
    await refresh();
    setStatus(text.profileSaved(profile.name));
  }

  /** Profilden yeni bir CV oluşturup düzenleyiciye geçer. */
  async function createFromProfile(profile: ProfileRecord) {
    const document = profileToDocument(profile);
    await saveDocument(document);
    router.push(`/builder/${document.id}`);
  }

  /** Profilin kendi içeriğini editörde düzenler (yeni CV üretmez). */
  function editProfile(profile: ProfileRecord) {
    router.push(`/builder/profile/${profile.id}`);
  }

  async function renameProfile(profile: ProfileRecord) {
    const name = window.prompt(text.profileNamePrompt, profile.name)?.trim();
    if (!name || name === profile.name) return;
    await saveProfile({ ...profile, name });
    await refresh();
    setStatus(text.profileRenamed(name));
  }

  async function duplicateProfile(profile: ProfileRecord) {
    const copy = documentToProfile(profile.document, `${profile.name} — ${locale === "tr" ? "Kopya" : "Copy"}`);
    await saveProfile(copy);
    await refresh();
  }

  async function removeProfile(profile: ProfileRecord) {
    if (!window.confirm(text.confirmDeleteProfile(profile.name))) return;
    await deleteProfile(profile.id);
    await refresh();
  }

  function exportProfile(profile: ProfileRecord) {
    try {
      downloadBytes(exportJsonResume(profile.document), createJsonResumeFilename(profile.name), "application/json");
      setStatus(text.profileExported(profile.name));
    } catch (error) {
      setStatus(locale === "tr" && error instanceof Error ? error.message : text.profileExportFailed);
    }
  }

  async function importProfileFile(file: File) {
    try {
      if (file.size > MAX_JSON_RESUME_BYTES) throw new Error(text.jsonResumeTooLarge);
      const document = importJsonResume(new Uint8Array(await file.arrayBuffer()), locale);
      const profile = await saveProfile(documentToProfile(document, document.title));
      await refresh();
      setStatus(text.profileImported(profile.name));
    } catch (error) {
      setStatus(locale === "tr" && error instanceof Error ? error.message : text.profileImportFailed);
    }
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

      <section className="wizard-start-card" aria-label={text.aiImportCardTitle}>
        <div>
          <p className="eyebrow">{text.aiImportEyebrow}</p>
          <h2>{text.aiImportCardTitle}</h2>
          <p>{text.aiImportCardHint}</p>
        </div>
        <button type="button" className="primary-button" onClick={() => setAiImportOpen(true)}>
          {text.importWithAi}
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
            <button type="button" className="small-button" onClick={() => setAiImportOpen(true)}>
              {text.importWithAi}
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
                    <button disabled={document.broken} onClick={() => void saveAsProfile(document)}>
                      {text.saveAsProfile}
                    </button>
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

      <section className="documents-section">
        <div className="section-title-row">
          <h2>{text.profilesTitle}</h2>
          <div className="section-title-actions">
            <span>{text.profileCount(profiles.length)}</span>
            <input
              ref={profileImportInputRef}
              type="file"
              className="sr-only"
              accept=".json,application/json"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void importProfileFile(file);
                event.currentTarget.value = "";
              }}
            />
            <button type="button" className="small-button" onClick={() => profileImportInputRef.current?.click()}>
              {text.importProfile}
            </button>
          </div>
        </div>
        <p className="section-hint">{text.profilesHint}</p>
        {profiles.length === 0 ? (
          <div className="empty-state">
            <strong>{text.noProfiles}</strong>
            <p>{text.noProfilesHint}</p>
          </div>
        ) : (
          <div className="document-list">
            {profiles.map((profile) => (
              <article className="document-row" key={profile.id}>
                <button
                  type="button"
                  className="document-thumb-button"
                  onClick={() => setPreview(profile.document)}
                  aria-label={text.enlargePreview(profile.name)}
                >
                  <DocumentThumbnail document={profile.document} width={54} heightRatio={0.9} />
                </button>
                <button className="document-main" onClick={() => editProfile(profile)}>
                  <span>
                    <strong>{profile.name}</strong>
                    <small>
                      {`${profile.document.targetRole || text.noTargetRole} · ${text.blockCount(profile.document.blocks.length)}`}
                    </small>
                  </span>
                </button>
                <time>{new Date(profile.updatedAt).toLocaleDateString(locale === "tr" ? "tr-TR" : "en-US")}</time>
                <details className="row-action-menu">
                  <summary aria-label={text.profileActions(profile.name)}>•••</summary>
                  <div className="row-actions">
                    <button onClick={() => editProfile(profile)}>{text.edit}</button>
                    <button onClick={() => void createFromProfile(profile)}>{text.createResume}</button>
                    <button onClick={() => void renameProfile(profile)}>{text.rename}</button>
                    <button onClick={() => exportProfile(profile)}>{text.jsonResume}</button>
                    <button onClick={() => void duplicateProfile(profile)}>{text.duplicate}</button>
                    <button className="danger-text" onClick={() => void removeProfile(profile)}>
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

      {aiImportOpen && (
        <AiImportDialog locale={locale} onClose={() => setAiImportOpen(false)} onImport={importFromAi} />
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
    aiImportEyebrow: "Mevcut CV’n mi var?", aiImportCardTitle: "Hazır CV’ni yapay zekâ ile aktar", aiImportCardHint: "Sıfırdan doldurma; CV’ni bir AI aracına verip dönen dosyayı yapıştırarak saniyeler içinde düzenlenebilir hâle getir.",
    chooseTemplate: "Alternatif: şablonla başla", templateHint: "Doğrudan editöre geçmek istiyorsan bir tasarım seç.", useSample: "Örnek içerikle doldur", showTemplates: "Şablonları göster", hideTemplates: "Şablonları gizle", startWithTemplate: "Bu şablonla başla",
    localDocuments: "Yerel belgeler", documentCount: (count: number) => `${count} belge`,
    clearDrafts: (count: number) => `${count} boş taslağı temizle`,
    confirmClearDrafts: (count: number) => `Hiç doldurulmamış ${count} taslak silinecek. Devam edilsin mi?`,
    draftsCleared: (count: number) => `${count} boş taslak silindi.`, restoreBackup: "Yedeği yükle", importJsonResume: "JSON Resume içe aktar", importWithAi: "AI ile içe aktar", backupAll: "Tümünü yedekle", deleteAll: "Tümünü sil",
    noResumes: "Henüz CV yok.", noResumesHint: "Sihirbazla ilk CV’ni oluşturabilir veya alternatif olarak bir şablon seçebilirsin.", enlargePreview: (title: string) => `${title} önizlemesini büyüt`, documentActions: (title: string) => `${title} belge işlemleri`, brokenDocument: "Bu belge güncel biçime taşınamadı", noTargetRole: "Hedef pozisyon belirtilmedi", blockCount: (count: number) => `${count} bölüm`, unreadableCannotBackup: "Okunamayan belge yedeklenemez", unreadableCannotExport: "Okunamayan belge dışa aktarılamaz", exportJsonResumeHint: "Standart JSON Resume dosyasını indir", backup: "Yedekle", jsonResume: "JSON Resume", duplicate: "Çoğalt", tailorToJob: "İlana uyarla", delete: "Sil", edit: "Düzenle", saveAsProfile: "Profile kaydet",
    profilesTitle: "Profiller", profilesHint: "Bilgilerini bir kez kaydet; düzenle, dışa aktar ve sonraki CV'lerini tekrar girmeden bu profillerden başlat.", profileCount: (count: number) => `${count} profil`, importProfile: "Profil içe aktar", noProfiles: "Henüz profil yok.", noProfilesHint: "AI ile içe aktardığında profil kendiliğinden oluşur; ayrıca bir CV’nin “•••” menüsünden ya da sihirbaz bitişinden de profile kaydedebilirsin.", profileActions: (name: string) => `${name} profil işlemleri`, createResume: "CV oluştur", rename: "Yeniden adlandır", unreadableProfile: "Bu belge okunamadı, profil olarak kaydedilemedi.", profileNamePrompt: "Profil adı:", profileSaved: (name: string) => `“${name}” profili kaydedildi.`, profileRenamed: (name: string) => `Profil “${name}” olarak yeniden adlandırıldı.`, confirmDeleteProfile: (name: string) => `“${name}” profili silinsin mi? Bu işlem geri alınamaz.`, profileExported: (name: string) => `“${name}” profili JSON olarak indirildi.`, profileExportFailed: "Profil dışa aktarılamadı.", profileImported: (name: string) => `“${name}” profili içe aktarıldı.`, profileImportFailed: "Profil içe aktarılamadı.",
  },
  en: {
    unreadableDuplicate: "This document could not be read or duplicated.", unreadableVariant: "This document could not be read or tailored to a job posting.", unreadableBackup: "This document could not be read or backed up.", unreadableJsonResume: "This document could not be read or exported as JSON Resume.",
    backupDownloaded: (title: string) => `Downloaded a JSON backup of “${title}”.`, backupFailed: "The resume could not be backed up.",
    allBackedUp: (count: number) => `Downloaded ${count} resumes in one JSON backup.`, allBackupFailed: "The resumes could not be backed up.",
    backupTooLarge: "The JSON backup exceeds the 50 MB limit.", restored: (count: number) => `Restored ${count} resumes without overwriting existing documents.`, restoreFailed: "The backup could not be restored.", jsonResumeTooLarge: "The JSON Resume file exceeds the 50 MB limit.", jsonResumeImported: (title: string) => `Imported “${title}” from JSON Resume.`, jsonResumeImportFailed: "The JSON Resume file could not be imported.", jsonResumeDownloaded: (title: string) => `Downloaded “${title}” as JSON Resume.`, jsonResumeExportFailed: "The resume could not be exported as JSON Resume.",
    confirmDelete: (title: string) => `Delete “${title}”? This cannot be undone.`, confirmDeleteAll: (count: number) => `Delete all ${count} documents from this device? This cannot be undone.`, allDeleted: "All local documents were deleted.",
    localOnly: "Only on this device", resumes: "Your resumes", localDescription: "No account, no server. Documents stay in your browser's IndexedDB.", languageSelection: "Language selection", createNew: "Create a new resume",
    recommended: "Recommended start", wizardTitle: "Build your resume with guided questions", wizardHint: "Shape the content first, then choose a design using your own information.", wizardStart: "Start the wizard", wizardCreating: "Preparing…", wizardCreateFailed: "The wizard draft could not be created.", wizardDraft: (step: number) => `Wizard draft · Step ${step}`, wizardContinue: "Continue wizard",
    aiImportEyebrow: "Already have a resume?", aiImportCardTitle: "Bring your existing resume in with AI", aiImportCardHint: "Skip filling it from scratch; hand your CV to an AI tool and paste the result back to get an editable resume in seconds.",
    chooseTemplate: "Alternative: start with a template", templateHint: "Choose a design if you want to go straight to the editor.", useSample: "Fill with sample content", showTemplates: "Show templates", hideTemplates: "Hide templates", startWithTemplate: "Start with this template",
    localDocuments: "Local documents", documentCount: (count: number) => `${count} document${count === 1 ? "" : "s"}`,
    clearDrafts: (count: number) => `Clear ${count} empty draft${count === 1 ? "" : "s"}`,
    confirmClearDrafts: (count: number) => `${count} draft${count === 1 ? "" : "s"} you never filled in will be deleted. Continue?`,
    draftsCleared: (count: number) => `Deleted ${count} empty draft${count === 1 ? "" : "s"}.`, restoreBackup: "Restore backup", importJsonResume: "Import JSON Resume", importWithAi: "Import with AI", backupAll: "Back up all", deleteAll: "Delete all",
    noResumes: "No resumes yet.", noResumesHint: "Build your first resume with the wizard or choose a template as an alternative.", enlargePreview: (title: string) => `Enlarge preview of ${title}`, documentActions: (title: string) => `Actions for ${title}`, brokenDocument: "This document could not be migrated", noTargetRole: "No target role", blockCount: (count: number) => `${count} section${count === 1 ? "" : "s"}`, unreadableCannotBackup: "An unreadable document cannot be backed up", unreadableCannotExport: "An unreadable document cannot be exported", exportJsonResumeHint: "Download the standard JSON Resume file", backup: "Back up", jsonResume: "JSON Resume", duplicate: "Duplicate", tailorToJob: "Tailor to job", delete: "Delete", edit: "Edit", saveAsProfile: "Save as profile",
    profilesTitle: "Profiles", profilesHint: "Save your information once, then edit, export, and start future resumes from a profile without retyping.", profileCount: (count: number) => `${count} profile${count === 1 ? "" : "s"}`, importProfile: "Import profile", noProfiles: "No profiles yet.", noProfilesHint: "A profile is created automatically when you import with AI; you can also save one from a resume’s “•••” menu or at the end of the wizard.", profileActions: (name: string) => `Actions for ${name}`, createResume: "Create resume", rename: "Rename", unreadableProfile: "This document could not be read or saved as a profile.", profileNamePrompt: "Profile name:", profileSaved: (name: string) => `Saved the “${name}” profile.`, profileRenamed: (name: string) => `Renamed the profile to “${name}”.`, confirmDeleteProfile: (name: string) => `Delete the “${name}” profile? This cannot be undone.`, profileExported: (name: string) => `Downloaded the “${name}” profile as JSON.`, profileExportFailed: "The profile could not be exported.", profileImported: (name: string) => `Imported the “${name}” profile.`, profileImportFailed: "The profile could not be imported.",
  },
} as const;
