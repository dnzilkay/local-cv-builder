import type { TextContent } from "pdfjs-dist/types/src/display/api";

let configured = false;

async function getPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  if (!configured) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    configured = true;
  }
  return pdfjs;
}

/**
 * Üretilen PDF'in metin katmanını geri okur. ATS puanının ayrıştırılabilirlik
 * bölümü bu çıktıya dayanır; sessizce boş dönmek yanıltıcı bir "sorun yok" izlenimi
 * vereceği için okuma başarısız olduğunda hata fırlatılır.
 */
export async function extractPdfText(bytes: Uint8Array) {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: bytes.slice() });
  const document = await loadingTask.promise;

  try {
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(textItemsToLines(content.items));
    }

    const text = pages.join("\n");
    if (!text.trim()) {
      throw new Error(
        `PDF ${document.numPages} sayfa içeriyor ama metin katmanı boş okundu.`,
      );
    }
    return text;
  } finally {
    await loadingTask.destroy();
  }
}

/**
 * PDF.js metin öğelerini görsel satırlarına geri toplar. ATS karşılaştırması için
 * boşluk yeterliydi; yerel CV aktarımında ise bölüm başlıklarının ayrı satırda
 * kalması gerekir. `hasEOL` yoksa dikey koordinat değişimini satır sınırı sayarız.
 */
export function textItemsToLines(items: TextContent["items"]) {
  const positioned = items.flatMap((item) => {
    if (!("str" in item) || !item.str.trim()) return [];
    return [{
      str: item.str.trim(),
      x: item.transform[4],
      y: item.transform[5],
      width: item.width,
      height: Math.max(item.height, Math.abs(item.transform[3]), 1),
    }];
  }).sort((left, right) => right.y - left.y || left.x - right.x);

  const visualLines: typeof positioned[] = [];
  for (const item of positioned) {
    const line = visualLines.find((candidate) => {
      const baseline = candidate.reduce((total, current) => total + current.y, 0) / candidate.length;
      const tolerance = Math.max(2, Math.min(item.height, candidate[0].height) * 0.35);
      return Math.abs(baseline - item.y) <= tolerance;
    });
    if (line) line.push(item);
    else visualLines.push([item]);
  }

  const output: string[] = [];
  let previousBaseline: number | null = null;
  let previousHeight = 0;
  for (const visualLine of visualLines) {
    visualLine.sort((left, right) => left.x - right.x);
    const baseline = visualLine.reduce((total, item) => total + item.y, 0) / visualLine.length;
    const height = Math.max(...visualLine.map((item) => item.height));
    if (previousBaseline !== null && previousBaseline - baseline > Math.max(previousHeight, height) * 1.7) {
      output.push("");
    }

    const segments: string[] = [];
    let segment = "";
    let previousEnd: number | null = null;
    for (const item of visualLine) {
      const gap = previousEnd === null ? 0 : item.x - previousEnd;
      // Bir sözcük aralığı çoğu fontta 2-6 PDF birimidir. Daha büyük boşluklar
      // tablo hücresi veya yan sütun sınırıdır; bunu sekme olarak korumak sonraki
      // aşamada tarih / ünvan / kurum sütunlarının yeniden kurulmasını sağlar.
      const columnBreak = previousEnd !== null && gap > Math.max(12, item.height * 1.25);
      if (columnBreak && segment.trim()) {
        segments.push(segment.replace(/\s+/g, " ").trim());
        segment = "";
        previousEnd = null;
      }

      const innerGap = previousEnd === null ? 0 : item.x - previousEnd;
      const separator = previousEnd === null || innerGap <= Math.max(1, item.height * 0.12) ? "" : " ";
      segment += `${separator}${item.str}`;
      previousEnd = item.x + item.width;
    }
    if (segment.trim()) segments.push(segment.replace(/\s+/g, " ").trim());
    if (segments.length) output.push(segments.join("\t"));
    previousBaseline = baseline;
    previousHeight = height;
  }

  return output.join("\n");
}
