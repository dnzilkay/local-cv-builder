import {
  PDFDocument,
  PDFString,
  appendBezierCurve,
  clip,
  closePath,
  endPath,
  LineCapStyle,
  lineTo,
  moveTo,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  type PDFImage,
} from "pdf-lib";
import { fullWidthFlowHeight, fullWidthHeaderHeight, type PaginationResult } from "@/lib/layout/paginate";
import {
  columnOffset,
  headerBandHeight,
  sidebarBandRect,
  sidebarTop,
  type PageGeometry,
} from "@/lib/layout/units";
import { decodeDataUrl } from "@/lib/photo";
import { PdfFontSet } from "@/lib/pdf/font-set";
import {
  extractContactIcons,
  extractFills,
  extractImages,
  extractRules,
  extractTextRuns,
  extractVectorIcons,
  type ContactIconBox,
} from "@/lib/pdf/line-boxes";
import type { ResumeDocument } from "@/types/resume";

export type PdfExportInput = {
  document: ResumeDocument;
  layout: PaginationResult;
  geometry: PageGeometry;
  /** Atomların gerçek ölçülerle render edildiği gizli ölçüm katmanı. */
  measureRoot: HTMLElement;
};

export type PdfExportResult = {
  bytes: Uint8Array;
  pageCount: number;
  durationMs: number;
};

/**
 * PDF, önizlemenin ekran görüntüsü olarak değil, ölçüm katmanından okunan gerçek
 * metin satırlarından üretilir. Her satır tek bir metin komutu olarak yazıldığı için
 * çıktı seçilebilir, aranabilir ve ATS ayrıştırıcıları tarafından doğru sırada okunur.
 */
export async function exportResumePdf({
  document,
  layout,
  geometry,
  measureRoot,
}: PdfExportInput): Promise<PdfExportResult> {
  const startedAt = performance.now();
  const doc = await PDFDocument.create();
  const fontkit = (await import("@pdf-lib/fontkit")).default;
  doc.registerFontkit(fontkit);

  // Atom kimlikleri `blokId:sonek` biçimindedir; CSS seçici kaçışlarına güvenmek yerine
  // ölçüm katmanı tek seferde taranıp eşleme kurulur (hem daha hızlı hem daha sağlam).
  const elements = new Map<string, HTMLElement>();
  for (const node of measureRoot.querySelectorAll<HTMLElement>("[data-atom-id]")) {
    const id = node.dataset.atomId;
    if (id) elements.set(id, node);
  }

  const embeddedImages = new Map<string, PDFImage | null>();
  const fonts = await PdfFontSet.create(doc, document.theme.fontId);
  const variants = new Map<string, Awaited<ReturnType<PdfFontSet["prepare"]>>>();
  const variantFor = async (bold: boolean, italic: boolean) => {
    const weight = bold ? 700 : 400;
    const style = italic ? "italic" : "normal";
    const key = `${weight}-${style}`;
    const cached = variants.get(key);
    if (cached) return cached;
    const loaded = await fonts.prepare(weight, style);
    variants.set(key, loaded);
    return loaded;
  };

  const bandColor =
    document.page.columns === 2 && document.theme.sidebarBackground
      ? hexToRgb(document.theme.sidebarBackground)
      : null;

  const headerHeight = fullWidthHeaderHeight(layout);
  const fullFlowHeight = fullWidthFlowHeight(layout);
  const bandColorHeader = document.theme.headerBand ? hexToRgb(document.theme.headerBand) : null;

  for (const layoutPage of layout.pages) {
    const page = doc.addPage([geometry.width, geometry.height]);

    // Başlık bandı yalnızca başlığın bulunduğu sayfada, her şeyin altına çizilir.
    if (bandColorHeader && headerHeight !== null && layoutPage.index === 0) {
      const height = headerBandHeight(geometry, headerHeight);
      page.drawRectangle({
        x: 0,
        y: geometry.height - height,
        width: geometry.width,
        height,
        color: rgb(bandColorHeader.r, bandColorHeader.g, bandColorHeader.b),
      });
      if (document.theme.headerPattern === "diagonal") {
        const bottom = geometry.height - height;
        const slant = height * 0.55;
        for (let x = -slant; x < geometry.width; x += 30) {
          page.drawLine({
            start: { x, y: geometry.height },
            end: { x: x + slant, y: bottom },
            thickness: 16,
            color: rgb(0, 0, 0),
            opacity: 0.24,
          });
        }
      }
    }

    // Yan sütun şeridi her sayfada, diğer her şeyin altına çizilir.
    if (bandColor) {
      const top = sidebarTop(geometry, layoutPage.index === 0 ? fullFlowHeight : null);
      const band = sidebarBandRect(geometry, document.theme.sidebarSide, top);
      page.drawRectangle({
        x: band.x,
        y: geometry.height - band.y - band.height,
        width: band.width,
        height: band.height,
        color: rgb(bandColor.r, bandColor.g, bandColor.b),
      });
    }

    for (const column of layoutPage.columns) {
      const columnLeft =
        geometry.margins.left +
        columnOffset(column.slot, geometry, document.page.columns, document.theme.sidebarSide);

      for (const placed of column.atoms) {
        const element = elements.get(placed.atom.id);
        if (!element) continue;

        const atomTop = geometry.margins.top + placed.y;

        // Arka planlar ve görseller metnin altında kalsın diye önce çizilir.
        for (const fill of extractFills(element)) {
          const fillX = columnLeft + fill.x;
          const fillY = geometry.height - (atomTop + fill.y) - fill.height;
          const color = rgb(fill.color.r, fill.color.g, fill.color.b);
          // Görsellerdeki ile aynı yol: yuvarlatılmış yol kırpma alanı yapılır ve
          // dolgu onun içine çizilir. Ayrı bir dolgu operatörüne gerek kalmaz.
          if (fill.radius > 0) {
            page.pushOperators(
              pushGraphicsState(),
              ...roundedRectPath(fillX, fillY, fill.width, fill.height, fill.radius),
              clip(),
              endPath(),
            );
          }
          page.drawRectangle({
            x: fillX,
            y: fillY,
            width: fill.width,
            height: fill.height,
            color,
          });
          if (fill.radius > 0) page.pushOperators(popGraphicsState());
        }

        for (const image of extractImages(element)) {
          const embedded = await embedImage(doc, embeddedImages, image.src);
          if (!embedded) continue;
          const x = columnLeft + image.x;
          const y = geometry.height - (atomTop + image.y) - image.height;
          if (image.radius > 0) {
            // pdf-lib'de kırpma yolu doğrudan sunulmaz; grafik durumu kaydedilip
            // yuvarlatılmış yol kırpma alanı olarak ayarlanır ve görsel içine çizilir.
            page.pushOperators(
              pushGraphicsState(),
              ...roundedRectPath(x, y, image.width, image.height, image.radius),
              clip(),
              endPath(),
            );
          }
          page.drawImage(embedded, { x, y, width: image.width, height: image.height });
          if (image.radius > 0) page.pushOperators(popGraphicsState());
        }

        for (const icon of extractContactIcons(element)) {
          drawContactIcon(page, icon, columnLeft, atomTop, geometry.height);
        }

        for (const icon of extractVectorIcons(element)) {
          // `drawSvgPath` yolun sol üst köşesini verilen noktaya oturtur ve
          // SVG'nin y-aşağı eksenini kendisi çevirir; ölçek 24 birimlik görünüm
          // kutusundan gelir.
          for (const path of icon.paths) {
            page.drawSvgPath(path, {
              x: columnLeft + icon.x,
              y: geometry.height - (atomTop + icon.y),
              scale: icon.size / 24,
              borderColor: rgb(icon.color.r, icon.color.g, icon.color.b),
              borderWidth: icon.strokeWidth,
              borderLineCap: LineCapStyle.Round,
            });
          }
        }

        for (const run of extractTextRuns(element)) {
          const variant = await variantFor(run.bold, run.italic);
          const baseline = atomTop + run.lineTop + fonts.baselineOffset(variant, run.fontSize, run.lineHeight);
          const y = geometry.height - baseline;
          let x = columnLeft + run.x;
          const color = rgb(run.color.r, run.color.g, run.color.b);

          if (Math.abs(run.letterSpacing) < 0.01) {
            for (const segment of fonts.segment(variant, run.text, run.fontSize)) {
              page.drawText(segment.text, { x, y, size: run.fontSize, font: segment.font, color });
              x += segment.width;
            }
          } else {
            // pdf-lib yüksek seviyeli API'de karakter aralığı sunmuyor. İzleme
            // yalnızca kısa başlık/ad satırlarında kullanıldığı için karakterleri
            // tek tek çizmek, tarayıcıdaki gerçek aralığı PDF'e kayıpsız taşır.
            const characters = Array.from(run.text);
            for (const [index, character] of characters.entries()) {
              for (const segment of fonts.segment(variant, character, run.fontSize)) {
                page.drawText(segment.text, { x, y, size: run.fontSize, font: segment.font, color });
                x += segment.width;
              }
              if (index < characters.length - 1) x += run.letterSpacing;
            }
          }

          const totalWidth = x - (columnLeft + run.x);
          if (run.underline) {
            page.drawLine({
              start: { x: columnLeft + run.x, y: y - run.fontSize * 0.12 },
              end: { x: columnLeft + run.x + totalWidth, y: y - run.fontSize * 0.12 },
              thickness: Math.max(0.4, run.fontSize * 0.05),
              color,
            });
          }
          if (run.href) {
            addLinkAnnotation(doc, page, run.href, {
              x: columnLeft + run.x,
              y: y - run.fontSize * 0.25,
              width: totalWidth,
              height: run.fontSize * 1.2,
            });
          }
        }

        // Başlık altı çizgileri, aksan çubukları ve zaman çizelgesi çizgileri
        // metin değildir; ayrıca çizilir.
        for (const rule of extractRules(element)) {
          const startY = geometry.height - (atomTop + rule.y);
          const start = { x: columnLeft + rule.x, y: startY };
          const end = rule.vertical
            ? { x: columnLeft + rule.x, y: startY - rule.width }
            : { x: columnLeft + rule.x + rule.width, y: startY };
          page.drawLine({
            start,
            end,
            thickness: rule.thickness,
            color: rgb(rule.color.r, rule.color.g, rule.color.b),
          });
        }
      }
    }
  }

  doc.setTitle(document.title);
  if (document.header.fullName) doc.setAuthor(document.header.fullName);
  doc.setSubject(document.targetRole || document.title);
  doc.setCreator("Local CV Builder");
  doc.setProducer("Local CV Builder");
  doc.setLanguage(document.locale === "tr" ? "tr-TR" : "en-US");
  doc.setCreationDate(new Date());

  const bytes = await doc.save();
  return {
    bytes,
    pageCount: layout.pages.length,
    durationMs: Math.round(performance.now() - startedAt),
  };
}

/** İletişim ikonlarını metne çevirmeden PDF'e basit vektör çizgileriyle çizer. */
function drawContactIcon(
  page: ReturnType<PDFDocument["addPage"]>,
  icon: ContactIconBox,
  columnLeft: number,
  atomTop: number,
  pageHeight: number,
) {
  const x = columnLeft + icon.x;
  const y = pageHeight - (atomTop + icon.y) - icon.height;
  const size = Math.min(icon.width, icon.height);
  const left = x + (icon.width - size) / 2;
  const bottom = y + (icon.height - size) / 2;
  const color = rgb(icon.color.r, icon.color.g, icon.color.b);
  const thickness = Math.max(0.45, size * 0.085);
  const line = (x1: number, y1: number, x2: number, y2: number) =>
    page.drawLine({
      start: { x: left + x1 * size, y: bottom + y1 * size },
      end: { x: left + x2 * size, y: bottom + y2 * size },
      thickness,
      color,
    });
  const circle = (cx: number, cy: number, radius: number) =>
    page.drawCircle({
      x: left + cx * size,
      y: bottom + cy * size,
      size: radius * size,
      borderColor: color,
      borderWidth: thickness,
    });

  if (icon.kind === "email") {
    page.drawRectangle({
      x: left + size * 0.08,
      y: bottom + size * 0.2,
      width: size * 0.84,
      height: size * 0.6,
      borderColor: color,
      borderWidth: thickness,
    });
    line(0.1, 0.76, 0.5, 0.45);
    line(0.9, 0.76, 0.5, 0.45);
    return;
  }

  if (icon.kind === "phone") {
    line(0.25, 0.78, 0.72, 0.25);
    line(0.18, 0.72, 0.28, 0.82);
    line(0.68, 0.18, 0.82, 0.3);
    circle(0.18, 0.77, 0.08);
    circle(0.77, 0.23, 0.08);
    return;
  }

  if (icon.kind === "location") {
    circle(0.5, 0.62, 0.28);
    circle(0.5, 0.64, 0.07);
    line(0.3, 0.42, 0.5, 0.08);
    line(0.7, 0.42, 0.5, 0.08);
    return;
  }

  if (icon.kind === "linkedin") {
    page.drawRectangle({
      x: left + size * 0.08,
      y: bottom + size * 0.08,
      width: size * 0.84,
      height: size * 0.84,
      borderColor: color,
      borderWidth: thickness,
    });
    circle(0.28, 0.69, 0.055);
    line(0.28, 0.53, 0.28, 0.27);
    line(0.48, 0.53, 0.48, 0.27);
    line(0.48, 0.49, 0.7, 0.53);
    line(0.7, 0.53, 0.7, 0.27);
    return;
  }

  if (icon.kind === "github") {
    circle(0.5, 0.52, 0.38);
    line(0.26, 0.8, 0.3, 0.91);
    line(0.74, 0.8, 0.7, 0.91);
    line(0.34, 0.28, 0.28, 0.12);
    line(0.66, 0.28, 0.72, 0.12);
    return;
  }

  circle(0.5, 0.5, 0.42);
  line(0.08, 0.5, 0.92, 0.5);
  line(0.5, 0.08, 0.5, 0.92);
  line(0.2, 0.72, 0.8, 0.72);
  line(0.2, 0.28, 0.8, 0.28);
}

/**
 * Görseli bir kez gömüp yeniden kullanır. WebP'yi PDF doğrudan taşıyamadığı için
 * JPEG'e çevrilir; portreler zaten JPEG olarak kaydedilir, bu yol yalnızca dışarıdan
 * içe aktarılmış eski belgeler için devrededir.
 */
async function embedImage(
  doc: PDFDocument,
  cache: Map<string, PDFImage | null>,
  dataUrl: string,
): Promise<PDFImage | null> {
  const cached = cache.get(dataUrl);
  if (cached !== undefined) return cached;

  let embedded: PDFImage | null = null;
  try {
    const { bytes, mime } = decodeDataUrl(dataUrl);
    if (mime === "image/png") {
      embedded = await doc.embedPng(bytes);
    } else if (mime === "image/jpeg") {
      embedded = await doc.embedJpg(bytes);
    } else {
      embedded = await doc.embedJpg(decodeDataUrl(await toJpegDataUrl(dataUrl)).bytes);
    }
  } catch {
    // Bozuk bir görsel yüzünden PDF üretimi tamamen durmamalı.
    embedded = null;
  }
  cache.set(dataUrl, embedded);
  return embedded;
}

function hexToRgb(hex: string) {
  const value = hex.replace("#", "");
  return {
    r: parseInt(value.slice(0, 2), 16) / 255,
    g: parseInt(value.slice(2, 4), 16) / 255,
    b: parseInt(value.slice(4, 6), 16) / 255,
  };
}

async function toJpegDataUrl(dataUrl: string) {
  const response = await fetch(dataUrl);
  const bitmap = await createImageBitmap(await response.blob());
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.9);
  } finally {
    bitmap.close();
  }
}

/** Yuvarlatılmış dikdörtgen yolu; daire için yarıçap genişliğin yarısıdır. */
function roundedRectPath(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  // Çeyrek daireyi kübik bezier ile yaklaşıklayan sabit.
  const k = r * 0.5523;
  return [
    moveTo(x + r, y),
    lineTo(x + width - r, y),
    appendBezierCurve(x + width - r + k, y, x + width, y + r - k, x + width, y + r),
    lineTo(x + width, y + height - r),
    appendBezierCurve(
      x + width,
      y + height - r + k,
      x + width - r + k,
      y + height,
      x + width - r,
      y + height,
    ),
    lineTo(x + r, y + height),
    appendBezierCurve(x + r - k, y + height, x, y + height - r + k, x, y + height - r),
    lineTo(x, y + r),
    appendBezierCurve(x, y + r - k, x + r - k, y, x + r, y),
    closePath(),
  ];
}

function addLinkAnnotation(
  doc: PDFDocument,
  page: ReturnType<PDFDocument["addPage"]>,
  href: string,
  box: { x: number; y: number; width: number; height: number },
) {
  const url = /^(?:https?:|mailto:|tel:)/i.test(href) ? href : `https://${href}`;
  const annotation = doc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [box.x, box.y, box.x + box.width, box.y + box.height],
    Border: [0, 0, 0],
    A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
  });
  page.node.addAnnot(doc.context.register(annotation));
}
