"use client";

import { useEffect, useMemo, useState } from "react";
import { documentForTemplate, TemplatePreview } from "@/components/editor/TemplatePreview";
import { DocumentLightbox } from "@/components/preview/DocumentLightbox";
import { MeasureLayer } from "@/components/preview/ResumePreview";
import { useResumeLayout } from "@/components/preview/useResumeLayout";
import { FONTS } from "@/lib/fonts";
import { shouldUseDocumentForTemplatePreview, templatePreviewDocumentKey } from "@/lib/template-preview";
import { allTemplates, templateQuality } from "@/lib/templates/presets";
import type { Locale, ResumeDocument, TemplatePackage } from "@/types/resume";

type PhotoFilter = "without" | "with";

const pageCountCache = new Map<string, number>();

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
  initialPhotoFilter = "without",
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
  /** Galerinin açılışta göstereceği fotoğraf yerleşimi. */
  initialPhotoFilter?: PhotoFilter;
  /** Sihirbazda kartlar tek satırda yatay ilerler. */
  compact?: boolean;
  /** Gösterilecek şablonlar; verilmezse yerleşik temel şablonlar. */
  templates?: TemplatePackage[];
}) {
  const tr = locale === "tr";
  const resolvedActionLabel = actionLabel ?? (tr ? "Uygula" : "Apply");
  const available = useMemo(
    () => providedTemplates ?? allTemplates(locale),
    [locale, providedTemplates],
  );
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>(initialPhotoFilter);
  const templates = useMemo(
    () => available.map((template) => templateForPhotoFilter(template, photoFilter)),
    [available, photoFilter],
  );
  const [zoomed, setZoomed] = useState<TemplatePackage | null>(null);
  const [measurementKey, setMeasurementKey] = useState("");
  const [pageCounts, setPageCounts] = useState<Record<string, number>>({});
  const usesUserDocument = Boolean(sourceDocument && shouldUseDocumentForTemplatePreview(sourceDocument));
  const documentKey = useMemo(
    () => `${sourceDocument ? templatePreviewDocumentKey(sourceDocument) : `persona:${locale}`}:${photoFilter}`,
    [locale, photoFilter, sourceDocument],
  );
  const currentMeasurementKey = `${documentKey}:${showPageCount}`;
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
      <div className="template-filter" role="tablist" aria-label={tr ? "Fotoğraf kullanımı" : "Photo usage"}>
        {(["without", "with"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={photoFilter === value}
            className={photoFilter === value ? "active" : ""}
            onClick={() => {
              setPhotoFilter(value);
              setZoomed(null);
            }}
          >
            {value === "with"
              ? tr ? "Fotoğraflı" : "With photo"
              : tr ? "Fotoğrafsız" : "Without photo"}
            <span>{available.length}</span>
          </button>
        ))}
      </div>
      <p className="template-filter-note">
        {photoFilter === "with"
          ? tr
            ? `Aynı ${available.length} temel şablon, fotoğraf için tasarlanmış yerleşimleriyle gösteriliyor.`
            : `The same ${available.length} core templates with layouts designed for a portrait.`
          : tr
            ? `${available.length} temel şablon, fotoğraf alanı olmadan ve ATS odaklı gösteriliyor.`
            : `${available.length} core templates without a photo area and focused on ATS compatibility.`}
      </p>
      <div className="template-gallery">
        {templates.map((template) => {
          const pageCount = countFor(template);
          const quality = templateQuality(locale, template.id);
          const active = template.name === activeName;
          return (
            <article
              key={`${template.id}:${photoFilter}`}
              className="template-card"
              data-active={active || undefined}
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
                />
                <span className="template-zoom-hint" aria-hidden="true">
                  {tr ? "Büyüt" : "Enlarge"}
                </span>
              </button>
              <div className="template-meta">
                <div className="template-title-row">
                  <strong>{template.name}</strong>
                  {quality && (
                    <span className={`template-ats-badge ${quality.ats}`}>
                      ATS {atsLabel(locale, quality.ats)}
                    </span>
                  )}
                </div>
                <small>{template.description}</small>
                {quality && <small className="template-purpose"><b>{tr ? "En uygun:" : "Best for:"}</b> {quality.purpose}</small>}
                {quality && <small className="template-quality-note">{quality.note}</small>}
                {sourceDocument && !usesUserDocument && (
                  <small className="template-example-note">{tr ? "Örnek içerikle gösteriliyor" : "Shown with sample content"}</small>
                )}
                <div className="template-tags">
                  <span>{template.page.columns === 2 ? (tr ? "İki sütun" : "Two columns") : (tr ? "Tek sütun" : "One column")}</span>
                  <span>{FONTS[template.theme.fontId].label}</span>
                  {quality?.longContent && <span className="tag-long-content">{tr ? "Uzun içeriğe uygun" : "Long-content ready"}</span>}
                  {showPageCount && (
                    <span className="tag-page-count">
                      {pageCount === undefined ? (tr ? "Hesaplanıyor…" : "Calculating…") : `${pageCount} ${tr ? "sayfa" : pageCount === 1 ? "page" : "pages"}`}
                    </span>
                  )}
                  {template.header.photo && <span className="tag-accent">{tr ? "Fotoğraflı" : "With photo"}</span>}
                </div>
              </div>
              <button
                type="button"
                className={active ? "primary-button" : "secondary-button"}
                aria-pressed={active}
                onClick={() => onApply(template)}
              >
                {active ? tr ? "Seçildi" : "Selected" : resolvedActionLabel}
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

/**
 * Fotoğraf ayrı bir tasarım kataloğu oluşturmaz; aynı CV formatının başlık veya
 * yan sütun yerleşimini kullanır. Böylece iki sekmede içerik, tipografi ve ATS
 * kararı aynı kalır, yalnızca portrenin ayrılmış alanı değişir.
 */
function templateForPhotoFilter(template: TemplatePackage, filter: PhotoFilter): TemplatePackage {
  const photo = filter === "with"
    ? template.header.photo ?? photoPlacement(template)
    : null;
  return {
    ...template,
    header: { ...template.header, photo },
  };
}

function photoPlacement(template: TemplatePackage): NonNullable<TemplatePackage["header"]["photo"]> {
  if (template.page.columns === 2) {
    return { shape: "circle", size: 26, position: "side" };
  }
  if (template.header.align === "center") {
    return { shape: "circle", size: 24, position: "left" };
  }
  return {
    shape: "circle",
    size: 25,
    position: template.id === "modern" ? "right" : "left",
  };
}

function atsLabel(locale: Locale, level: "maximum" | "strong" | "balanced") {
  const labels = locale === "tr"
    ? { maximum: "en yüksek", strong: "yüksek", balanced: "dengeli" }
    : { maximum: "maximum", strong: "strong", balanced: "balanced" };
  return labels[level];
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
