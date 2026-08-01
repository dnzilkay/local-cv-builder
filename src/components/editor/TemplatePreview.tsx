"use client";

import { useMemo } from "react";
import { AtomView, themeVariables } from "@/components/preview/AtomView";
import { buildAtoms } from "@/lib/layout/atoms";
import { pageGeometry, ptToPx, sidebarBandRect } from "@/lib/layout/units";
import { applyTemplate } from "@/lib/packages";
import { createPersonaDocument } from "@/lib/templates/persona";
import type { Locale, TemplatePackage } from "@/types/resume";

const px = (pt: number) => `${ptToPx(pt)}px`;

/**
 * Şablon kartındaki önizleme, gerçek belge bileşenleriyle çizilir: aynı tipografi,
 * aynı renkler, aynı sütun düzeni. Sayfalama motoru çalıştırılmaz — kart zaten
 * sayfanın üst kısmını gösterdiği için taşan içerik kırpılır ve dokuz kart için
 * dokuz ölçüm turu ödenmez. Ölçüm olmadığı için kartlar doğrudan çizilir; tembel
 * yüklemenin getireceği karmaşıklık bu maliyete değmiyor.
 */
export function TemplatePreview({
  template,
  locale,
  width,
}: {
  template: TemplatePackage;
  locale: Locale;
  /** Kartın piksel genişliği; sayfa bu genişliğe ölçeklenir. */
  width: number;
}) {
  const document = useMemo(() => {
    const persona = createPersonaDocument(locale);
    // Portre yalnızca şablon öngörüyorsa gösterilir; `applyTemplate` yüklenmiş bir
    // görseli asla silmediği için bu kararı önizleme tarafında vermek gerekir.
    if (!template.header.photo) persona.header.photo = null;
    return applyTemplate(persona, template);
  }, [locale, template]);

  const geometry = useMemo(
    () => (document ? pageGeometry(document.page) : null),
    [document],
  );

  const atoms = useMemo(() => (document ? buildAtoms(document) : []), [document]);

  const scale = geometry ? width / ptToPx(geometry.width) : 1;
  const band =
    document && geometry && document.page.columns === 2 && document.theme.sidebarBackground
      ? sidebarBandRect(geometry, document.theme.sidebarSide)
      : null;

  return (
    <div
      className="template-preview"
      style={{ width, height: width * Math.SQRT2 * 0.82 }}
      aria-hidden="true"
    >
      {document && geometry && (
        <div
          className="template-preview-page"
          style={{
            ...themeVariables(document),
            width: px(geometry.width),
            height: px(geometry.height),
            paddingTop: px(geometry.margins.top),
            paddingRight: px(geometry.margins.right),
            paddingBottom: px(geometry.margins.bottom),
            paddingLeft: px(geometry.margins.left),
            transform: `scale(${scale})`,
          }}
        >
          {band && (
            <div
              className="cv-sidebar-band"
              style={{ left: px(band.x), width: px(band.width) }}
            />
          )}
          <div className="template-preview-flow" data-columns={document.page.columns}>
            {(["full", "main", "side"] as const).map((slot) => {
              const slotAtoms = atoms.filter((atom) => atom.column === slot);
              if (slotAtoms.length === 0) return null;
              const isSide = slot === "side" && document.page.columns === 2;
              const isMain = slot === "main" && document.page.columns === 2;
              return (
                <div
                  key={slot}
                  className="template-preview-column"
                  data-slot={slot}
                  style={{
                    width: isSide
                      ? px(geometry.sideWidth)
                      : isMain
                        ? px(geometry.mainWidth)
                        : "100%",
                    // Başlık her zaman üstte; yan sütun tarafına göre ana sütunun
                    // soluna ya da sağına düşer.
                    order: slot === "full" ? 0 : isSide && document.theme.sidebarSide === "left" ? 1 : slot === "main" ? 2 : 3,
                    marginLeft: isSide && document.theme.sidebarSide === "right" ? px(geometry.columnGap) : 0,
                    marginRight: isSide && document.theme.sidebarSide === "left" ? px(geometry.columnGap) : 0,
                  }}
                >
                  {slotAtoms.map((atom) => (
                    <div
                      key={atom.id}
                      style={{
                        marginTop: px(atom.spaceBefore),
                        ["--cv-size" as string]: `${atom.fontSize}pt`,
                        ["--cv-heading-size" as string]: `${atom.headingSize}pt`,
                      }}
                    >
                      <AtomView render={atom.render} document={document} />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
