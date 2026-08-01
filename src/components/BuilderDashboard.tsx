"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { TemplateGallery } from "@/components/editor/TemplateGallery";
import { createBlankDocument, createSampleDocument, duplicateDocument } from "@/lib/defaults";
import { deleteDocument, getDocument, listDocuments, saveDocument, type DocumentSummary } from "@/lib/db";
import { applyTemplate, importProject } from "@/lib/packages";
import { getLocalePreference, setLocalePreference } from "@/lib/preferences";
import type { Locale, TemplatePackage } from "@/types/resume";

export function BuilderDashboard() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [locale, setLocale] = useState<Locale>("tr");
  const [status, setStatus] = useState("");
  /**
   * Yeni belgede başlangıç içeriği. Şablon seçimiyle dik bir tercih olduğu için
   * ayrı bir kart değil, galerinin üstünde tek bir anahtar olarak sunulur.
   */
  const [withSample, setWithSample] = useState(true);

  useEffect(() => {
    queueMicrotask(() => setLocale(getLocalePreference()));
    void listDocuments().then(setDocuments);
  }, []);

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
    setDocuments(await listDocuments());
  }

  async function remove(document: DocumentSummary) {
    if (!window.confirm(`“${document.title}” silinsin mi? Bu işlem geri alınamaz.`)) return;
    await deleteDocument(document.id);
    setDocuments(await listDocuments());
  }

  async function importFile(file?: File) {
    if (!file) return;
    try {
      const document = importProject(new Uint8Array(await file.arrayBuffer()));
      document.id = crypto.randomUUID();
      document.updatedAt = new Date().toISOString();
      await saveDocument(document);
      setDocuments(await listDocuments());
      setStatus("Proje yerel olarak içe aktarıldı.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Dosya içe aktarılamadı.");
    }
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
            <button type="button" className="secondary-button" onClick={() => inputRef.current?.click()}>
              .localcv içe aktar
            </button>
            <input
              accept=".localcv,application/zip"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                void importFile(file);
              }}
              ref={inputRef}
              type="file"
            />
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
          <span>{documents.length} belge</span>
        </div>
        {documents.length === 0 ? (
          <div className="empty-state">
            <strong>Henüz CV yok.</strong>
            <p>Yukarıdaki şablonlardan biriyle başlayabilir ya da yedeğini içe aktarabilirsin.</p>
          </div>
        ) : (
          <div className="document-list">
            {documents.map((document) => (
              <article className="document-row" key={document.id}>
                <button className="document-main" onClick={() => router.push(`/builder/${document.id}`)}>
                  <span className="document-monogram">
                    {document.title.slice(0, 2).toLocaleUpperCase("tr") || "CV"}
                  </span>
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
    </main>
  );
}
