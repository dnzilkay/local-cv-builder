import { expect, test } from "@playwright/test";
import { readPagePaths } from "./pdf-paths";

/**
 * Yan şerit önizlemede CSS ile, PDF'te ayrı bir dikdörtgen çizimiyle olur. İki
 * taraf ayrı kod yollarından geçtiği için başladığı noktanın kayması gözden
 * kaçabilir; test iki çıktının göreli konumunu karşılaştırır. Şerit, başlığın
 * yerleşimine göre sayfanın tepesinden veya tam genişlikteki başlığın altından
 * başlayabilir.
 */
test("yan şerit önizleme ve PDF'te aynı noktadan başlar", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto("/templates");

  const card = page.locator("article.template-card").filter({ hasText: "Kurumsal" }).first();
  await card.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/, { timeout: 15_000 });
  await expect(page.locator(".cv-page .cv-sidebar-band")).toBeVisible({ timeout: 15_000 });

  // Önizlemedeki şeridin sayfa üstüne olan uzaklığı; PDF'te de aynı olmalı.
  const previewTop = await page.locator(".cv-page .cv-sidebar-band").first().evaluate((band) => {
    const page = band.closest(".cv-page")!;
    return band.getBoundingClientRect().top - page.getBoundingClientRect().top;
  });
  const previewHeight = await page.locator(".cv-page").first().evaluate((element) => element.getBoundingClientRect().height);
  const previewTopRatio = previewTop / previewHeight;
  expect(previewTopRatio, "şerit sayfanın üst sınırının dışına taşmamalı").toBeGreaterThanOrEqual(0);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF indir" }).click();
  const download = await downloadPromise;
  const pdfPath = testInfo.outputPath("serit.pdf");
  await download.saveAs(pdfPath);

  // Kurumsal şerit soldadır; sol kenara dayanan ve boyunun yarısından uzun
  // çizim şerit dikdörtgenidir.
  const bands = (await readPagePaths(pdfPath)).filter(
    (path) => path.left < 0.002 && path.top - path.bottom > 0.5,
  );

  expect(bands.length, "PDF'te sol yan şerit yok").toBeGreaterThan(0);
  expect(Math.abs((1 - bands[0].top) - previewTopRatio), "şerit PDF ve önizlemede farklı noktadan başlıyor").toBeLessThan(0.005);
});
