import { expect, test } from "@playwright/test";
import { readPagePaths } from "./pdf-paths";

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

  // Sol kenardan başlayan, sayfanın üst kenarına değen ve boyunun yarısından
  // uzun bir çizim aranır: şerit budur.
  const bands = (await readPagePaths(pdfPath)).filter(
    (path) => path.left < 0.002 && path.top > 0.998 && path.top - path.bottom > 0.5,
  );

  expect(bands.length, "PDF'te sayfanın tepesinden inen tam boy şerit yok").toBeGreaterThan(0);
});
