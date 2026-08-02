"use client";

import { useMemo, useState } from "react";
import { TemplatePreview, personaForTemplate } from "@/components/editor/TemplatePreview";
import { DocumentLightbox } from "@/components/preview/DocumentLightbox";
import { FONTS } from "@/lib/fonts";
import { builtInTemplates } from "@/lib/templates/presets";
import type { Locale, TemplatePackage } from "@/types/resume";

type PhotoFilter = "without" | "with";

export function TemplateGallery({
  locale,
  activeName,
  actionLabel,
  onApply,
  previewWidth = 168,
}: {
  locale: Locale;
  /** Uygulanmış şablon adı bilinmiyorsa kart vurgulanmaz. */
  activeName?: string;
  /** Galeri hem yeni belge başlatmak hem mevcut belgeye uygulamak için kullanılır. */
  actionLabel?: string;
  onApply: (template: TemplatePackage) => void;
  /** Kart genişliği; dar editör panelinde küçük, dashboard'da geniş kullanılır. */
  previewWidth?: number;
}) {
  const tr = locale === "tr";
  const resolvedActionLabel = actionLabel ?? (tr ? "Uygula" : "Apply");
  const allTemplates = useMemo(() => builtInTemplates(locale), [locale]);
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>("without");
  const templates = useMemo(
    () => allTemplates.filter((template) => Boolean(template.header.photo) === (photoFilter === "with")),
    [allTemplates, photoFilter],
  );
  const [zoomed, setZoomed] = useState<TemplatePackage | null>(null);
  const withoutPhotoCount = allTemplates.filter((template) => !template.header.photo).length;
  const withPhotoCount = allTemplates.length - withoutPhotoCount;

  return (
    <>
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
        {templates.map((template) => (
          <article
            key={template.id}
            className="template-card"
            data-active={template.name === activeName || undefined}
          >
            {/* Küçük görüntü, kartı seçmeden şablonu tam sayfa incelemek için tıklanabilir. */}
            <button
              type="button"
              className="template-zoom-button"
              onClick={() => setZoomed(template)}
              aria-label={tr ? `${template.name} şablonunu büyüt` : `Enlarge ${template.name} template`}
            >
              <TemplatePreview template={template} locale={locale} width={previewWidth} />
              <span className="template-zoom-hint" aria-hidden="true">
                {tr ? "Büyüt" : "Enlarge"}
              </span>
            </button>
            <div className="template-meta">
              <strong>{template.name}</strong>
              <small>{template.description}</small>
              <div className="template-tags">
                <span>{template.page.columns === 2 ? (tr ? "İki sütun" : "Two columns") : (tr ? "Tek sütun" : "One column")}</span>
                <span>{FONTS[template.theme.fontId].label}</span>
                <span>{template.theme.baseFontSize} pt</span>
                {template.header.photo && <span className="tag-accent">{tr ? "Fotoğraflı" : "With photo"}</span>}
              </div>
            </div>
            <button type="button" className="secondary-button" onClick={() => onApply(template)}>
              {resolvedActionLabel}
            </button>
          </article>
        ))}
      </div>

      {zoomed && (
        <DocumentLightbox
          document={personaForTemplate(zoomed, locale)}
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
    </>
  );
}
