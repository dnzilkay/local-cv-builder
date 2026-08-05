import type { PageSetup, PageSize } from "@/types/resume";

/**
 * Tüm yerleşim hesapları PDF noktası (1 pt = 1/72 inç) ile yapılır. Tarayıcıda da
 * pt kullanıldığı için önizleme ile PDF çıktısı aynı ölçü sisteminde kalır.
 */
export const MM_TO_PT = 72 / 25.4;
export const PX_TO_PT = 72 / 96;

export const PAGE_SIZES: Record<PageSize, { width: number; height: number; label: string }> = {
  a4: { width: 595.28, height: 841.89, label: "A4 · 210 × 297 mm" },
  letter: { width: 612, height: 792, label: "Letter · 8.5 × 11 in" },
};

export const mmToPt = (mm: number) => mm * MM_TO_PT;
export const pxToPt = (px: number) => px * PX_TO_PT;
export const ptToPx = (pt: number) => pt / PX_TO_PT;

export type PageGeometry = {
  width: number;
  height: number;
  contentWidth: number;
  contentHeight: number;
  margins: { top: number; right: number; bottom: number; left: number };
  /** İki sütunlu düzende ana ve yan sütun genişlikleri. */
  mainWidth: number;
  sideWidth: number;
  columnGap: number;
};

export function pageGeometry(page: PageSetup): PageGeometry {
  const size = PAGE_SIZES[page.size];
  const margins = {
    top: mmToPt(page.margins.top),
    right: mmToPt(page.margins.right),
    bottom: mmToPt(page.margins.bottom),
    left: mmToPt(page.margins.left),
  };
  const contentWidth = size.width - margins.left - margins.right;
  const contentHeight = size.height - margins.top - margins.bottom;
  const columnGap = page.columns === 2 ? mmToPt(page.columnGap) : 0;
  const sideWidth = page.columns === 2 ? (contentWidth - columnGap) * page.sideColumnRatio : 0;
  const mainWidth = page.columns === 2 ? contentWidth - columnGap - sideWidth : contentWidth;

  return {
    width: size.width,
    height: size.height,
    contentWidth,
    contentHeight,
    margins,
    mainWidth,
    sideWidth,
    columnGap,
  };
}

/** Sütunun içerik kutusu içindeki sol konumu; yan sütun sola da alınabilir. */
export function columnOffset(
  slot: "full" | "main" | "side",
  geometry: PageGeometry,
  columns: 1 | 2,
  sidebarSide: "left" | "right",
) {
  if (columns === 1 || slot === "full") return 0;
  const sideFirst = sidebarSide === "left";
  if (slot === "side") return sideFirst ? 0 : geometry.mainWidth + geometry.columnGap;
  return sideFirst ? geometry.sideWidth + geometry.columnGap : 0;
}

/**
 * Başlık bandının yüksekliği: üst kenar boşluğu + başlık atomunun kendisi + altında
 * bir nefes payı. Ölçüme karışmaz, yalnızca arkaya çizilecek dikdörtgeni tanımlar;
 * önizleme ile PDF aynı fonksiyonu kullandığı için ikisi hiçbir zaman ayrışmaz.
 */
export function headerBandHeight(geometry: PageGeometry, headerAtomHeight: number) {
  // Bandın alt kenarı, başlık atomunun (kendi alt dolgusu dahil) bittiği yerdir.
  // Alt nefes payı artık `.cv-header[data-banded]` dolgusunda durur; buraya ayrıca
  // eklenirse bant içeriğin üstüne taşıp aradaki boşluğu yutuyordu.
  return geometry.margins.top + headerAtomHeight;
}

/**
 * Yan sütun şeridi kâğıdın kenarına kadar uzanır: kenar boşluğunu da kaplar, aksi
 * hâlde renk bandı sayfanın ortasında asılı kalır. Aynı dikdörtgen PDF'e de çizilir.
 */
export function sidebarBandRect(
  geometry: PageGeometry,
  sidebarSide: "left" | "right",
  /**
   * Şeridin başladığı yükseklik. Başlık tam genişlikte aktığında şerit sayfanın
   * tepesinden başlarsa ad ve iletişim koyu zeminin üstünde kalır ve okunmaz;
   * o durumda şerit başlığın bittiği yerden aşağı iner. Başlık geniş sütuna
   * alınmışsa böyle bir çakışma yoktur ve şerit kâğıdın tepesinden başlar.
   */
  top = 0,
) {
  const halfGap = geometry.columnGap / 2;
  const box = { y: top, height: geometry.height - top };
  if (sidebarSide === "left") {
    return { ...box, x: 0, width: geometry.margins.left + geometry.sideWidth + halfGap };
  }
  const x = geometry.margins.left + geometry.mainWidth + halfGap;
  return { ...box, x, width: geometry.width - x };
}

/**
 * Yan şeridin başlayacağı yükseklik: sayfada tam genişlikte akan içerik varsa
 * onun altından, yoksa kâğıdın tepesinden.
 */
export function sidebarTop(geometry: PageGeometry, fullFlowHeight: number | null) {
  return fullFlowHeight === null
    ? 0
    : geometry.margins.top + fullFlowHeight + Math.min(geometry.columnGap, 8);
}
