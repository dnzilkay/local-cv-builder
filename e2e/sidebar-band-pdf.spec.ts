import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";

/**
 * Başlığı geniş sütuna alan şablonlarda renkli yan şerit kâğıdın tepesinden
 * başlar. Bu, önizlemede CSS ile, PDF'te ayrı bir dikdörtgen çizimiyle olur:
 * iki taraf ayrı kod yollarından geçtiği için birinin kayması gözden kaçabilir.
 * Test şeridin PDF'te de sayfanın üst kenarına değdiğini doğrular.
 */
test("yan şerit PDF'te de sayfanın tepesinden başlar", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto("/templates-lab");
  // Galeri fotoğrafsız şablonlarla açılır; portreli düzen diğer sekmededir.
  await page.getByRole("tab", { name: "Fotoğraflı" }).click();

  const card = page.locator("article.template-card").filter({ hasText: "Koyu Sol Sütun" }).first();
  await card.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/, { timeout: 15_000 });
  await expect(page.locator(".cv-page .cv-sidebar-band")).toBeVisible({ timeout: 15_000 });

  // Önizlemedeki şeridin sayfa üstüne olan uzaklığı; PDF'te de aynı olmalı.
  const previewTop = await page.locator(".cv-page .cv-sidebar-band").first().evaluate((band) => {
    const page = band.closest(".cv-page")!;
    return band.getBoundingClientRect().top - page.getBoundingClientRect().top;
  });
  expect(previewTop, "şerit önizlemede sayfanın tepesinden başlamıyor").toBeLessThan(1);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF indir" }).click();
  const download = await downloadPromise;
  const pdfPath = testInfo.outputPath("serit.pdf");
  await download.saveAs(pdfPath);

  const loadingTask = getDocument({ data: new Uint8Array(await readFile(pdfPath)) });
  const pdf = await loadingTask.promise;
  try {
    const firstPage = await pdf.getPage(1);
    const height = firstPage.view[3];
    const operators = await firstPage.getOperatorList();

    /*
     * Sol kenardan başlayan, sayfanın üst kenarına değen ve boyunun yarısından
     * uzun yollar aranır. pdf.js her yolun sınırlayıcı kutusunu üçüncü argüman
     * olarak verir; ham koordinatları yorumlamaktan daha güvenilirdir.
     */
    const bands = [];
    for (let index = 0; index < operators.fnArray.length; index += 1) {
      if (operators.fnArray[index] !== OPS.constructPath) continue;
      const bounds = operators.argsArray[index][2] as Record<number, number>;
      const [minX, minY, , maxY] = [bounds[0], bounds[1], bounds[2], bounds[3]];
      if (minX < 1 && maxY - minY > height / 2 && Math.abs(maxY - height) < 1) bands.push(index);
    }

    expect(bands.length, "PDF'te sayfanın tepesinden inen tam boy şerit yok").toBeGreaterThan(0);
  } finally {
    await loadingTask.destroy();
  }
});
