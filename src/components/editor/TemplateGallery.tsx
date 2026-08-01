"use client";

import { useMemo } from "react";
import { TemplatePreview } from "@/components/editor/TemplatePreview";
import { FONTS } from "@/lib/fonts";
import { builtInTemplates } from "@/lib/templates/presets";
import type { Locale, TemplatePackage } from "@/types/resume";

export function TemplateGallery({
  locale,
  activeName,
  actionLabel = "Uygula",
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
  const templates = useMemo(() => builtInTemplates(locale), [locale]);

  return (
    <div className="template-gallery">
      {templates.map((template) => (
        <article
          key={template.id}
          className="template-card"
          data-active={template.name === activeName || undefined}
        >
          <TemplatePreview template={template} locale={locale} width={previewWidth} />
          <div className="template-meta">
            <strong>{template.name}</strong>
            <small>{template.description}</small>
            <div className="template-tags">
              <span>{template.page.columns === 2 ? "İki sütun" : "Tek sütun"}</span>
              <span>{FONTS[template.theme.fontId].label}</span>
              <span>{template.theme.baseFontSize} pt</span>
              {template.header.photo && <span className="tag-accent">Fotoğraflı</span>}
            </div>
          </div>
          <button type="button" className="secondary-button" onClick={() => onApply(template)}>
            {actionLabel}
          </button>
        </article>
      ))}
    </div>
  );
}
