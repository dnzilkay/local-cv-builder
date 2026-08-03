"use client";

import { useMemo } from "react";
import { AtomView, themeVariables } from "@/components/preview/AtomView";
import { buildAtoms } from "@/lib/layout/atoms";
import { pageGeometry, ptToPx } from "@/lib/layout/units";
import type { ResumeDocument } from "@/types/resume";

const px = (pt: number) => `${ptToPx(pt)}px`;

/**
 * Bir belgenin küçültülmüş görüntüsü: gerçek belge bileşenleriyle, gerçek tipografi
 * ve renklerle çizilir.
 *
 * Sayfalama motoru bilerek çalıştırılmaz. Küçük görüntü zaten sayfanın üst kısmını
 * gösterir, dolayısıyla her küçük resim için bir ölçüm turu ödemek anlamsız olurdu;
 * taşan içerik kırpılır. Gerçek sayfa bölünmesi gerektiğinde `ResumePreview` kullanılır.
 */
export function DocumentThumbnail({
  document,
  width,
  /** Sayfanın ne kadarının gösterileceği (1 = tam sayfa oranı). */
  heightRatio = 0.82,
  atomLimit,
}: {
  document: ResumeDocument;
  width: number;
  heightRatio?: number;
  /** Galeri kartlarında DOM maliyetini belge uzunluğundan bağımsız tutar. */
  atomLimit?: number;
}) {
  const geometry = useMemo(() => pageGeometry(document.page), [document.page]);
  const atoms = useMemo(() => {
    const built = buildAtoms(document);
    return atomLimit === undefined ? built : built.slice(0, atomLimit);
  }, [atomLimit, document]);

  const scale = width / ptToPx(geometry.width);

  return (
    <div
      className="doc-thumb"
      style={{ width, height: width * Math.SQRT2 * heightRatio }}
      aria-hidden="true"
    >
      <div
        className="doc-thumb-page"
        style={{
          ...themeVariables(document),
          width: px(geometry.width),
          height: px(geometry.height),
          paddingTop: px(geometry.margins.top),
          paddingRight: px(geometry.margins.right),
          paddingBottom: px(geometry.margins.bottom),
          paddingLeft: px(geometry.margins.left),
          transform: `scale(${scale})`,
          // Başlık bandı burada CSS ile kâğıt kenarına taşırılır; küçük görüntüde
          // ölçüm turu olmadığı için negatif kenar boşluğu güvenle kullanılabilir.
          ["--thumb-pad-top" as string]: px(geometry.margins.top),
          ["--thumb-pad-right" as string]: px(geometry.margins.right),
          ["--thumb-pad-left" as string]: px(geometry.margins.left),
        }}
      >
        <div className="doc-thumb-flow">
          {(["full", "main", "side"] as const).map((slot) => {
            const slotAtoms = atoms.filter((atom) => atom.column === slot);
            if (slotAtoms.length === 0) return null;
            const isSide = slot === "side" && document.page.columns === 2;
            const isMain = slot === "main" && document.page.columns === 2;
            return (
              <div
                key={slot}
                className="doc-thumb-column"
                data-slot={slot}
                data-banded={isSide && document.theme.sidebarBackground ? true : undefined}
                data-side={isSide ? document.theme.sidebarSide : undefined}
                style={{
                  width: isSide ? px(geometry.sideWidth) : isMain ? px(geometry.mainWidth) : "100%",
                  // Başlık her zaman üstte; yan sütun tarafına göre ana sütunun soluna ya da sağına düşer.
                  order:
                    slot === "full"
                      ? 0
                      : isSide && document.theme.sidebarSide === "left"
                        ? 1
                        : slot === "main"
                          ? 2
                          : 3,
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
    </div>
  );
}
