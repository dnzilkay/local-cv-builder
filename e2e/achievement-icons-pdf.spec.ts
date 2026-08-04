import { expect, test } from "@playwright/test";
import { readPagePaths } from "./pdf-paths";

/**
 * Öne çıkanlar kartlarının ikonları PDF'e vektör olarak taşınır. Şekil DOM'daki
 * SVG'den okunup yeniden çizildiği için, önizlemede görünüp çıktıda kaybolması
 * ya da başka bir yere düşmesi mümkün: test ikonun sayfadaki oranlı konumunu
 * önizlemeden alır ve PDF'te aynı kutunun içinde bir çizim arar.
 */
test("öne çıkanlar ikonlarını PDF'e vektör olarak taşır", async ({ page }, testInfo) => {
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

  const icon = page.locator(".cv-page .cv-achievement-icon").first();
  await expect(icon).toBeVisible({ timeout: 15_000 });

  /** Konum sayfa boyutuna oranlanır; önizlemenin yakınlaştırma oranından bağımsız kalır. */
  const box = await icon.evaluate((element) => {
    const sheet = element.closest(".cv-page")!.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    return {
      left: (rect.left - sheet.left) / sheet.width,
      right: (rect.right - sheet.left) / sheet.width,
      bottom: 1 - (rect.bottom - sheet.top) / sheet.height,
      top: 1 - (rect.top - sheet.top) / sheet.height,
    };
  });
  expect(box.right - box.left, "ikon önizlemede çizilmemiş").toBeGreaterThan(0);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF indir" }).click();
  const download = await downloadPromise;
  const pdfPath = testInfo.outputPath("ikonlar.pdf");
  await download.saveAs(pdfPath);

  // Yolun tamamı ikonun kutusuna sığmalı: SVG şekli kutunun bir bölümünü kaplar,
  // ama dışına taşıyorsa ölçek ya da konum yanlış demektir.
  const margin = 0.003;
  const inside = (await readPagePaths(pdfPath)).filter(
    (path) =>
      path.left >= box.left - margin &&
      path.right <= box.right + margin &&
      path.bottom >= box.bottom - margin &&
      path.top <= box.top + margin,
  );

  expect(inside.length, "ikon PDF'te önizlemedeki kutuda çizilmemiş").toBeGreaterThan(0);
});
