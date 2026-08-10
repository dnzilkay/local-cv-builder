"use client";

import { MeasureLayer, ResumePreview } from "@/components/preview/ResumePreview";
import { useResumeLayout } from "@/components/preview/useResumeLayout";
import { ptToPx } from "@/lib/layout/units";
import type { ResumeDocument } from "@/types/resume";

/**
 * Belgenin gerçek sayfalama çıktısını kart boyutuna küçültür.
 *
 * Küçük resim için ayrı bir akış kurmak; tam genişlik, ana sütun ve yan sütun
 * atomlarını yeniden sıraladığı için editördeki sayfadan farklı bir CV
 * gösteriyordu. Burada ölçüm, satır bölme, sütun konumu ve bantlar ana önizleme
 * ile aynı bileşenlerden gelir. Kapsayıcı yalnızca ilk sayfayı kırpar.
 */
export function DocumentThumbnail({
  document,
  width,
  /** Sayfanın ne kadarının gösterileceği (1 = tam sayfa oranı). */
  heightRatio = 0.82,
}: {
  document: ResumeDocument;
  width: number;
  heightRatio?: number;
}) {
  const {
    document: measured,
    sourceMeasureAtoms,
    atoms,
    geometry,
    layout,
    sourceMeasureRef,
    measureRef,
  } = useResumeLayout(document);
  const scale = width / ptToPx(geometry.width);

  return (
    <div
      className="doc-thumb"
      style={{ width, height: width * (geometry.height / geometry.width) * heightRatio }}
      aria-hidden="true"
    >
      <MeasureLayer
        atoms={sourceMeasureAtoms}
        document={measured}
        geometry={geometry}
        containerRef={sourceMeasureRef}
      />
      <MeasureLayer atoms={atoms} document={measured} geometry={geometry} containerRef={measureRef} />
      <ResumePreview document={measured} geometry={geometry} layout={layout} zoom={scale} />
    </div>
  );
}
