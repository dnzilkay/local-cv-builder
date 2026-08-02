"use client";

import { useEffect, useState } from "react";
import { MeasureLayer, ResumePreview } from "@/components/preview/ResumePreview";
import { useResumeLayout } from "@/components/preview/useResumeLayout";
import type { ResumeDocument } from "@/types/resume";

const ZOOM_STEPS = [0.5, 0.65, 0.8, 1];

/**
 * Belgenin sayfa sayfa büyük önizlemesi. Küçük görüntüden farklı olarak burada
 * gerçek ölçüm ve sayfalama çalışır: kullanıcı kaç sayfa olduğunu ve sayfaların
 * nerede bölündüğünü olduğu gibi görür.
 */
export function DocumentLightbox({
  document,
  title,
  subtitle,
  actionLabel,
  onClose,
  onAction,
}: {
  document: ResumeDocument;
  /** Başlıkta gösterilecek ad; belgede belge adı, şablonda şablon adı. */
  title: string;
  subtitle?: string;
  actionLabel: string;
  onClose: () => void;
  onAction: () => void;
}) {
  const tr = document.locale === "tr";
  const [zoom, setZoom] = useState(0.65);
  const { document: measured, atoms, geometry, layout, measureRef } = useResumeLayout(document);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    // Katman açıkken arkadaki liste kaymasın.
    const previous = window.document.body.style.overflow;
    window.document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={tr ? `${title} önizlemesi` : `${title} preview`}
      onClick={(event) => {
        // Yalnızca dışarıya tıklandığında kapanır.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <MeasureLayer atoms={atoms} document={measured} geometry={geometry} containerRef={measureRef} />

      <div className="lightbox-panel">
        <header className="lightbox-bar">
          <div>
            <strong>{title}</strong>
            <span>
              {layout.pageCount} {tr ? "sayfa" : layout.pageCount === 1 ? "page" : "pages"}
              {subtitle ? ` · ${subtitle}` : ""}
            </span>
          </div>
          <div className="lightbox-actions">
            <div className="zoom-controls">
              {ZOOM_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  className={zoom === step ? "active" : ""}
                  onClick={() => setZoom(step)}
                >
                  {Math.round(step * 100)}%
                </button>
              ))}
            </div>
            <button type="button" className="primary-button" onClick={onAction}>
              {actionLabel}
            </button>
            <button type="button" className="icon-button" onClick={onClose} aria-label={tr ? "Kapat" : "Close"}>
              ✕
            </button>
          </div>
        </header>

        <div className="lightbox-stage">
          <ResumePreview document={measured} geometry={geometry} layout={layout} zoom={zoom} />
        </div>
      </div>
    </div>
  );
}
