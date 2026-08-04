import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

/**
 * Öne çıkanlar ızgarası satır satır atomlaşıyor ve kartlar yan yana diziliyor.
 * Yerleşim CSS ızgarasıyla kurulduğu için asıl risk metnin PDF'e sırasız ya da
 * eksik düşmesi: bu testi geçmek, ATS'in kartları da okuyabildiği anlamına gelir.
 */
test("öne çıkanlar kartlarını PDF metin katmanına taşır", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto("/builder");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );

  const openGallery = page.getByRole("button", { name: "Şablonları göster" });
  if (await openGallery.count()) await openGallery.click();

  const template = page.locator("article.template-card").filter({ hasText: "ATS Sade" }).first();
  await template.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/, { timeout: 15_000 });

  const cards = page.locator(".cv-page .cv-achievement");
  await expect(cards.first()).toBeVisible({ timeout: 15_000 });
  const previewTitles = await page.locator(".cv-page .cv-achievement-title").allInnerTexts();
  expect(previewTitles.length).toBeGreaterThan(0);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF indir" }).click();
  const download = await downloadPromise;
  const pdfPath = testInfo.outputPath("one-cikanlar.pdf");
  await download.saveAs(pdfPath);

  const loadingTask = getDocument({ data: new Uint8Array(await readFile(pdfPath)) });
  const pdf = await loadingTask.promise;
  try {
    let text = "";
    for (let index = 1; index <= pdf.numPages; index += 1) {
      const content = await (await pdf.getPage(index)).getTextContent();
      text += content.items.map((item) => ("str" in item ? item.str : "")).join(" ");
    }
    for (const title of previewTitles) {
      expect(text, `"${title}" PDF metnine düşmemiş`).toContain(title);
    }
  } finally {
    await loadingTask.destroy();
  }
});
