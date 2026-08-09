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
function textItemsToLines(items: TextContent["items"]) {
  const lines: string[] = [];
  let line: string[] = [];
  let previousY: number | null = null;

  function flush() {
    const value = line.join(" ").replace(/\s+/g, " ").trim();
    if (value) lines.push(value);
    line = [];
  }

  for (const item of items) {
    if (!("str" in item) || !item.str.trim()) continue;
    const y = item.transform[5];
    if (previousY !== null && Math.abs(y - previousY) > 2) flush();
    line.push(item.str);
    previousY = y;
    if (item.hasEOL) flush();
  }
  flush();
  return lines.join("\n");
}
