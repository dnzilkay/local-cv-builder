"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import { DocumentLightbox } from "@/components/preview/DocumentLightbox";
import { DocumentThumbnail } from "@/components/preview/DocumentThumbnail";
import { createBlankDocument, createSampleDocument, duplicateDocument } from "@/lib/defaults";
import {
  clearAllLocalData,
  deleteDocument,
  getDocument,
  listDocuments,
  saveDocument,
  type DocumentSummary,
} from "@/lib/db";
import { applyTemplate } from "@/lib/packages";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import type { Locale, ResumeDocument, TemplatePackage } from "@/types/resume";

export function BuilderDashboard() {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [locale, setLocale] = useState<Locale>("tr");
  const [status, setStatus] = useState("");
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

      {status && <p className="inline-status">{status}</p>}

      <section className="documents-section">
        <div className="section-title-row">
          <h2>Yerel belgeler</h2>
          <div className="section-title-actions">
            <span>{documents.length} belge</span>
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
