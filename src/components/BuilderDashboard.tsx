"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import { DocumentLightbox } from "@/components/preview/DocumentLightbox";
import { DocumentThumbnail } from "@/components/preview/DocumentThumbnail";
import { createBlankDocument, createSampleDocument, duplicateDocument } from "@/lib/defaults";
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
import { applyTemplate, downloadBytes } from "@/lib/packages";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import type { Locale, ResumeDocument, TemplatePackage } from "@/types/resume";

export function BuilderDashboard() {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [locale, setLocale] = useState<Locale>("tr");
  const [status, setStatus] = useState("");
  const importInputRef = useRef<HTMLInputElement>(null);
  /**
   * Yeni belgede başlangıç içeriği. Şablon seçimiyle dik bir tercih olduğu için
   * ayrı bir kart değil, galerinin üstünde tek bir anahtar olarak sunulur.
   */
  const [withSample, setWithSample] = useState(true);
  /** Listedeki küçük görüntüler için yüklenen tam belgeler. */
  const [loaded, setLoaded] = useState<Record<string, ResumeDocument>>({});
  const [preview, setPreview] = useState<ResumeDocument | null>(null);

  useEffect(() => {
    queueMicrotask(() => setLocale(getLocalePreference()));
    void refresh();
  }, []);

  /**
   * Liste özetleri ile birlikte belgelerin kendisi de yüklenir; küçük görüntüler
   * gerçek belgeden çizildiği için özet tek başına yetmez.
   */
  async function refresh() {
    const summaries = await listDocuments();
    setDocuments(summaries);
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

  async function duplicate(summary: DocumentSummary) {
    const source = await getDocument(summary.id);
    if (!source) {
      setStatus("Bu belge okunamadı, çoğaltılamadı.");
      return;
    }
    await saveDocument(duplicateDocument(source));
    await refresh();
  }

  async function backupOne(summary: DocumentSummary) {
    const source = await getDocument(summary.id);
    if (!source) {
      setStatus("Bu belge okunamadı, yedeklenemedi.");
      return;
    }
    try {
      downloadBytes(exportResumeBackup([source]), createBackupFilename(source.title), "application/json");
      setStatus(`“${source.title}” JSON yedeği indirildi.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "CV yedeklenemedi.");
    }
  }

  async function backupAll() {
    try {
      const sources = await Promise.all(
        documents.filter((document) => !document.broken).map((document) => getDocument(document.id)),
      );
      const readable = sources.filter((document): document is ResumeDocument => Boolean(document));
      downloadBytes(exportResumeBackup(readable), createBackupFilename(), "application/json");
      setStatus(`${readable.length} CV tek JSON yedeğinde indirildi.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "CV’ler yedeklenemedi.");
    }
  }

  async function restoreBackup(file: File) {
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error("JSON yedeği 50 MB boyut sınırını aşıyor.");
      const restored = importResumeBackup(new Uint8Array(await file.arrayBuffer()));
      await Promise.all(restored.map((document) => saveDocument(document)));
      await refresh();
      setStatus(`${restored.length} CV geri yüklendi; mevcut belgelerin üzerine yazılmadı.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Yedek geri yüklenemedi.");
    }
  }

  async function remove(document: DocumentSummary) {
    if (!window.confirm(`“${document.title}” silinsin mi? Bu işlem geri alınamaz.`)) return;
    await deleteDocument(document.id);
    await refresh();
  }

  async function clearAll() {
    if (
      !window.confirm(
        `${documents.length} belgenin tamamı bu cihazdan silinecek. Bu işlem geri alınamaz. Devam edilsin mi?`,
      )
    ) {
      return;
    }
    await clearAllLocalData();
    await refresh();
    setStatus("Bütün yerel belgeler silindi.");
  }

  return (
    <main className="dashboard-shell">
      <AppHeader compact />
      <section className="dashboard-hero">
        <div>
          <p className="eyebrow">Yalnızca bu cihazda</p>
          <h1>CV’lerin</h1>
          <p>Hesap yok, sunucu yok. Belgeler tarayıcındaki IndexedDB’de kalır.</p>
        </div>
        <div className="locale-toggle" aria-label="Dil seçimi">
          {(["tr", "en"] as Locale[]).map((item) => (
            <button
              className={locale === item ? "active" : ""}
              key={item}
              onClick={() => {
                setLocale(item);
                setLocalePreference(item);
              }}
            >
              {item.toUpperCase()}
            </button>
          ))}
        </div>
      </section>

      <section className="start-section" aria-label="Yeni CV oluştur">
        <div className="start-bar">
          <div>
            <h2>Bir şablon seç, başla</h2>
            <p>Şablon yalnızca düzeni belirler; bölümleri sonra istediğin gibi değiştirebilirsin.</p>
          </div>
          <div className="start-options">
            <label className="switch-label">
              <input
                type="checkbox"
                checked={withSample}
                onChange={(event) => setWithSample(event.target.checked)}
              />
              Örnek içerikle doldur
            </label>
          </div>
        </div>

        <TemplateGallery
          locale={locale}
          actionLabel="Bu şablonla başla"
          onApply={(template) => void createFromTemplate(template)}
        />
      </section>

      {status && <p className="inline-status" role="status" aria-live="polite">{status}</p>}

      <section className="documents-section">
        <div className="section-title-row">
          <h2>Yerel belgeler</h2>
          <div className="section-title-actions">
            <span>{documents.length} belge</span>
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
              Yedeği yükle
            </button>
            {documents.some((document) => !document.broken) && (
              <button type="button" className="small-button" onClick={() => void backupAll()}>
                Tümünü yedekle
              </button>
            )}
            {documents.length > 0 && (
              <button type="button" className="danger-text small-button" onClick={() => void clearAll()}>
                Tümünü sil
              </button>
            )}
          </div>
        </div>
        {documents.length === 0 ? (
          <div className="empty-state">
            <strong>Henüz CV yok.</strong>
            <p>Yukarıdaki şablonlardan biriyle yeni bir CV oluşturabilirsin.</p>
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
                    aria-label={`${document.title} önizlemesini büyüt`}
                  >
                    <DocumentThumbnail document={loaded[document.id]} width={54} heightRatio={0.9} />
                  </button>
                ) : (
                  <span className="document-monogram">
                    {document.title.slice(0, 2).toLocaleUpperCase("tr") || "CV"}
                  </span>
                )}
                <button className="document-main" onClick={() => router.push(`/builder/${document.id}`)}>
                  <span>
                    <strong>{document.title}</strong>
                    <small>
                      {document.broken
                        ? "Bu belge güncel biçime taşınamadı"
                        : `${document.targetRole || "Hedef pozisyon belirtilmedi"} · ${document.blockCount} bölüm · ${document.locale.toUpperCase()}`}
                    </small>
                  </span>
                </button>
                <time>{new Date(document.updatedAt).toLocaleDateString("tr-TR")}</time>
                <div className="row-actions">
                  <button
                    disabled={document.broken}
                    title={document.broken ? "Okunamayan belge yedeklenemez" : undefined}
                    onClick={() => void backupOne(document)}
                  >
                    Yedekle
                  </button>
                  <button onClick={() => void duplicate(document)}>Çoğalt</button>
                  <button className="danger-text" onClick={() => void remove(document)}>
                    Sil
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {preview && (
        <DocumentLightbox
          document={preview}
          title={preview.title}
          subtitle={`${preview.blocks.filter((block) => block.visible).length} bölüm`}
          actionLabel="Düzenle"
          onClose={() => setPreview(null)}
          onAction={() => router.push(`/builder/${preview.id}`)}
        />
      )}
    </main>
  );
}
