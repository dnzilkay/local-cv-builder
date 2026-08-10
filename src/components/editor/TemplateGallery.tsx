"use client";

import { useEffect, useMemo, useState } from "react";
import { documentForTemplate, TemplatePreview } from "@/components/editor/TemplatePreview";
import { DocumentLightbox } from "@/components/preview/DocumentLightbox";
import { MeasureLayer } from "@/components/preview/ResumePreview";
import { useResumeLayout } from "@/components/preview/useResumeLayout";
import { FONTS } from "@/lib/fonts";
import { shouldUseDocumentForTemplatePreview, templatePreviewDocumentKey } from "@/lib/template-preview";
import { allTemplates } from "@/lib/templates/presets";
import type { Locale, ResumeDocument, TemplatePackage } from "@/types/resume";

type PhotoFilter = "without" | "with";

const pageCountCache = new Map<string, number>();

/**
 * Kartta çizilecek en fazla atom sayısı. Sınır DOM maliyetini uzun belgelerden
 * bağımsız tutmak için var; ama bir sayfayı dolduracak kadar yüksek olmalı.
 * Önceki değer (12) sayfanın yarısını boş bırakıyor, iki sütunlu şablonlarda
 * yan sütunda tek bir başlık kalıyordu: şablonlar birbirinden ayırt edilemiyordu.
 */
const THUMBNAIL_ATOM_LIMIT = 44;

export function TemplateGallery({
  locale,
  activeName,
  actionLabel,
  onApply,
  // A4 sayfası bu genişlikte çizilir. 168 px'te gövde metni okunaksız kalıyordu:
  // kullanıcı şablonu seçerken aslında hiçbir şey göremiyordu.
  previewWidth = 300,
  sourceDocument,
  showPageCount = false,
  initialPhotoFilter,
  compact = false,
  templates: providedTemplates,
}: {
  locale: Locale;
  /** Uygulanmış şablon adı bilinmiyorsa kart vurgulanmaz. */
  activeName?: string;
  /** Galeri hem yeni belge başlatmak hem mevcut belgeye uygulamak için kullanılır. */
  actionLabel?: string;
  onApply: (template: TemplatePackage) => void;
  /** Kart genişliği; dar editör panelinde küçük, dashboard'da geniş kullanılır. */
  previewWidth?: number;
  /** Yeterli içerik varsa persona yerine bu belge kullanılır. */
  sourceDocument?: ResumeDocument;
  showPageCount?: boolean;
  initialPhotoFilter?: PhotoFilter;
  /** Sihirbazda kartlar tek satırda yatay ilerler. */
  compact?: boolean;
  /** Gösterilecek şablonlar; verilmezse yerleşik ve deneysel şablonların tamamı. */
  templates?: TemplatePackage[];
}) {
  const tr = locale === "tr";
  const resolvedActionLabel = actionLabel ?? (tr ? "Uygula" : "Apply");
  const available = useMemo(
    () => providedTemplates ?? allTemplates(locale),
    [locale, providedTemplates],
  );
  const withoutPhotoCount = available.filter((template) => !template.header.photo).length;
  const withPhotoCount = available.length - withoutPhotoCount;
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>(
    () => initialPhotoFilter ?? (withoutPhotoCount > 0 ? "without" : "with"),
  );
  // Fotoğraf gereksinimi şablonun kendisinden okunur; ayrı bir liste tutulmaz.
  const templates = useMemo(
    () => available.filter((template) => Boolean(template.header.photo) === (photoFilter === "with")),
    [available, photoFilter],
  );
  const [zoomed, setZoomed] = useState<TemplatePackage | null>(null);
  const [measurementKey, setMeasurementKey] = useState("");
  const [pageCounts, setPageCounts] = useState<Record<string, number>>({});
  const usesUserDocument = Boolean(sourceDocument && shouldUseDocumentForTemplatePreview(sourceDocument));
  const documentKey = useMemo(
    () => sourceDocument ? templatePreviewDocumentKey(sourceDocument) : `persona:${locale}`,
    [locale, sourceDocument],
  );
  const currentMeasurementKey = `${documentKey}:${photoFilter}:${showPageCount}`;
  const measurementReady = measurementKey === currentMeasurementKey;
  const countKey = (template: TemplatePackage) => `${documentKey}:${template.id}`;
  const countFor = (template: TemplatePackage) => pageCounts[countKey(template)] ?? pageCountCache.get(countKey(template));
  const pendingTemplate = measurementReady && showPageCount
    ? templates.find((template) => countFor(template) === undefined)
    : undefined;

  // Tam DOM ölçümü ilk kart render'ından sonra başlar; K7 ilk render bütçesini etkilemez.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMeasurementKey(currentMeasurementKey));
    return () => window.cancelAnimationFrame(frame);
  }, [currentMeasurementKey]);

  if (available.length === 0) {
    return (
      <div className={compact ? "empty-state compact" : "empty-state"} role="status">
        <strong>{tr ? "Yeni CV şablonları hazırlanıyor" : "New resume templates are in progress"}</strong>
        <p>
          {tr
            ? "Eski şablonlar kaldırıldı. Yeni tasarımlar eklendikçe burada görünecek."
            : "The previous templates were removed. New designs will appear here as they are added."}
        </p>
      </div>
    );
  }

  return (
    <div className={compact ? "template-gallery-shell compact" : "template-gallery-shell"}>
      <div className="template-filter" role="tablist" aria-label={locale === "tr" ? "Fotoğraf kullanımı" : "Photo usage"}>
        <button
          type="button"
          role="tab"
          aria-selected={photoFilter === "without"}
          className={photoFilter === "without" ? "active" : ""}
          onClick={() => setPhotoFilter("without")}
        >
          {locale === "tr" ? "Fotoğrafsız" : "Without photo"}
          <span>{withoutPhotoCount}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={photoFilter === "with"}
          className={photoFilter === "with" ? "active" : ""}
          onClick={() => setPhotoFilter("with")}
        >
          {locale === "tr" ? "Fotoğraflı" : "With photo"}
          <span>{withPhotoCount}</span>
        </button>
      </div>
      <p className="template-filter-note">
        {photoFilter === "without"
          ? locale === "tr"
            ? "ATS ve fotoğraf istenmeyen başvurular için sade seçenekler."
            : "Simple options for ATS screening and applications where photos are discouraged."
          : locale === "tr"
            ? "Fotoğrafın uygun olduğu ülke ve başvurular için portreli seçenekler."
            : "Portrait layouts for countries and applications where a photo is appropriate."}
      </p>
      <div className="template-gallery">
        {templates.map((template) => {
          const pageCount = countFor(template);
          return (
            <article
              key={template.id}
              className="template-card"
              data-active={template.name === activeName || undefined}
            >
              <button
                type="button"
                className="template-zoom-button"
                onClick={() => setZoomed(template)}
                aria-label={tr ? `${template.name} şablonunu büyüt` : `Enlarge ${template.name} template`}
              >
                <TemplatePreview
                  template={template}
                  locale={locale}
                  width={previewWidth}
                  sourceDocument={sourceDocument}
                  atomLimit={THUMBNAIL_ATOM_LIMIT}
                />
                <span className="template-zoom-hint" aria-hidden="true">
                  {tr ? "Büyüt" : "Enlarge"}
                </span>
              </button>
              <div className="template-meta">
                <strong>{template.name}</strong>
                <small>{template.description}</small>
                {sourceDocument && !usesUserDocument && (
                  <small className="template-example-note">{tr ? "Örnek içerikle gösteriliyor" : "Shown with sample content"}</small>
                )}
                <div className="template-tags">
                  <span>{template.page.columns === 2 ? (tr ? "İki sütun" : "Two columns") : (tr ? "Tek sütun" : "One column")}</span>
                  <span>{FONTS[template.theme.fontId].label}</span>
                  {showPageCount && (
                    <span className="tag-page-count">
                      {pageCount === undefined ? (tr ? "Hesaplanıyor…" : "Calculating…") : `${pageCount} ${tr ? "sayfa" : pageCount === 1 ? "page" : "pages"}`}
                    </span>
                  )}
                  {template.header.photo && <span className="tag-accent">{tr ? "Fotoğraflı" : "With photo"}</span>}
                </div>
              </div>
              <button type="button" className="secondary-button" onClick={() => onApply(template)}>
                {resolvedActionLabel}
              </button>
            </article>
          );
        })}
      </div>

      {pendingTemplate && (
        <TemplatePageMeasurement
          document={documentForTemplate(pendingTemplate, locale, sourceDocument)}
          onMeasured={(pageCount) => {
            const key = countKey(pendingTemplate);
            pageCountCache.set(key, pageCount);
            setPageCounts((current) => ({ ...current, [key]: pageCount }));
          }}
        />
      )}

      {zoomed && (
        <DocumentLightbox
          document={documentForTemplate(zoomed, locale, sourceDocument)}
          title={zoomed.name}
          subtitle={zoomed.description}
          actionLabel={resolvedActionLabel}
          onClose={() => setZoomed(null)}
          onAction={() => {
            const template = zoomed;
            setZoomed(null);
            onApply(template);
          }}
        />
      )}
    </div>
  );
}

function TemplatePageMeasurement({
  document,
  onMeasured,
}: {
  document: ResumeDocument;
  onMeasured: (pageCount: number) => void;
}) {
  const {
    document: measured,
    sourceMeasureAtoms,
    atoms,
    geometry,
    layout,
    sourceMeasureRef,
    measureRef,
    stale,
  } = useResumeLayout(document);

  useEffect(() => {
    if (stale || layout.unmeasuredAtomIds.length > 0) return;
    const frame = window.requestAnimationFrame(() => onMeasured(layout.pageCount));
    return () => window.cancelAnimationFrame(frame);
  }, [layout.pageCount, layout.unmeasuredAtomIds.length, onMeasured, stale]);

  return (
    <>
      <MeasureLayer atoms={sourceMeasureAtoms} document={measured} geometry={geometry} containerRef={sourceMeasureRef} />
      <MeasureLayer atoms={atoms} document={measured} geometry={geometry} containerRef={measureRef} />
    </>
  );
}
