import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const longParagraph = [
  "BASLANGIC",
  ...Array.from({ length: 850 }, (_, index) => `parca${String(index).padStart(4, "0")}`),
  "BITIS",
].join(" ");

test("uzun tek paragrafı eksiksiz olarak çok sayfalı PDF'e taşır", async ({ page }, testInfo) => {
  test.setTimeout(90_000);

  await page.goto("/resumes");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );
  await page.getByRole("button", { name: "Şablonları göster" }).click();
  await page.getByLabel("Örnek içerikle doldur").uncheck();

  const atsTemplate = page.locator("article.template-card").filter({ hasText: "ATS Sade" });
  await atsTemplate.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect
    .poll(() => readDocumentIds(page), {
      message: "Şablondan oluşturulan CV'nin IndexedDB'ye kaydedilmesi bekleniyordu.",
    })
    .toHaveLength(1);
  await expect(page).toHaveURL(/\/builder\/[^/]+$/, { timeout: 15_000 });

  await page.getByRole("button", { name: /Profesyonel Özet/ }).click();
  await page.locator(".block-item[data-active]").getByRole("button", { name: "Düzenle" }).click();
  await page.getByPlaceholder("Boş satır bırakarak yeni paragraf başlatabilirsin.").fill(longParagraph);

  await expect
    .poll(() => page.locator(".cv-page").count(), {
      message: "Uzun paragrafın birden fazla önizleme sayfasına bölünmesi bekleniyordu.",
      timeout: 30_000,
    })
    .toBeGreaterThan(1);
  await expect(page.locator(".overflow-hint.unsafe")).toHaveCount(0);

  const pdfButton = page.getByRole("button", { name: "PDF indir" });
  await expect(pdfButton).toBeEnabled({ timeout: 30_000 });

  const downloadPromise = page.waitForEvent("download");
  await pdfButton.click();
  const download = await downloadPromise;
  const pdfPath = testInfo.outputPath("uzun-paragraf.pdf");
  await download.saveAs(pdfPath);

  const bytes = await readFile(pdfPath);
  const loadingTask = getDocument({ data: new Uint8Array(bytes) });
  const pdf = await loadingTask.promise;

  try {
    expect(pdf.numPages).toBeGreaterThan(1);

    const pageTexts: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const pdfPage = await pdf.getPage(pageNumber);
      const content = await pdfPage.getTextContent();
      pageTexts.push(
        content.items
          .map((item) => ("str" in item ? item.str : ""))
          .filter(Boolean)
          .join(" "),
      );
    }

    expect(normalizePdfText(pageTexts.join("\n"))).toContain(normalizePdfText(longParagraph));
  } finally {
    await loadingTask.destroy();
  }

  await expect(page.locator(".status-banner")).toContainText(/PDF indirildi · \d+ sayfa/);
});

function normalizePdfText(value: string) {
  return value.normalize("NFKC").replace(/\s+/g, "").toLocaleLowerCase("tr");
}

async function readDocumentIds(page: import("@playwright/test").Page) {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve, reject) => {
        const request = indexedDB.open("local-cv-builder");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction("documents", "readonly");
          const keys = transaction.objectStore("documents").getAllKeys();
          keys.onerror = () => reject(keys.error);
          keys.onsuccess = () => resolve(keys.result.map(String));
          transaction.oncomplete = () => database.close();
        };
      }),
  );
}
