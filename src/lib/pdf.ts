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
      pages.push(
        content.items
          .map((item) => ("str" in item ? item.str : ""))
          .filter(Boolean)
          .join(" "),
      );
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
