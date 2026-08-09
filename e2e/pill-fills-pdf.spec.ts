import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";

/**
 * Yetkinlik çipleri ve dil seviyesi çubukları önizlemede dolgu olarak çizilir.
 * Metin katmanına girmedikleri için ATS okumasını etkilemezler — ama PDF'e
 * taşınmazlarsa kullanıcının gördüğü sayfa ile gönderdiği dosya ayrışır.
 *
 * Karşılaştırma sabit bir renge değil, önizlemenin kendisine karşı yapılır:
 * çipin hesaplanmış zemin rengi okunur ve aynı rengin PDF çizim listesinde
 * bulunması beklenir. Şablonun vurgu rengi değişse de test geçerli kalır.
 */
test("çip ve seviye çubuklarını PDF'e dolgu olarak taşır", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto("/resumes");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );

  // Belge yokken galeri zaten açık gelir; varsa açmak gerekir.
  const openGallery = page.getByRole("button", { name: "Şablonları göster" });
  if (await openGallery.count()) await openGallery.click();

  const modern = page.locator("article.template-card").filter({ hasText: "Modern" }).first();
  await modern.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/, { timeout: 15_000 });

  const chips = page.locator(".cv-page .cv-tag");
  await expect(chips.first()).toBeVisible({ timeout: 15_000 });

  /** Önizlemedeki çip zemini, PDF'in kullandığı `#rrggbb` yazımına çevrilir. */
  const expectedFill = await chips.first().evaluate((element) => {
    const parsed = getComputedStyle(element)
      .backgroundColor.match(/[\d.]+/g)!
      .slice(0, 3)
      .map(Number);
    // `rgb()` 0–255, `color(srgb …)` 0–1 verir; ikisini de aynı ölçeğe getir.
    const scale = parsed.some((channel) => channel > 1) ? 1 : 255;
    return `#${parsed.map((c) => Math.round(c * scale).toString(16).padStart(2, "0")).join("")}`;
  });

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF indir" }).click();
  const download = await downloadPromise;
  const pdfPath = testInfo.outputPath("cipler.pdf");
  await download.saveAs(pdfPath);

  const loadingTask = getDocument({ data: new Uint8Array(await readFile(pdfPath)) });
  const pdf = await loadingTask.promise;
  try {
    const firstPage = await pdf.getPage(1);
    const operators = await firstPage.getOperatorList();

    const fills = new Set<string>();
    let clipCount = 0;
    for (let index = 0; index < operators.fnArray.length; index += 1) {
      const fn = operators.fnArray[index];
      if (fn === OPS.setFillRGBColor) fills.add(String(operators.argsArray[index][0]).toLowerCase());
      if (fn === OPS.clip || fn === OPS.eoClip) clipCount += 1;
    }

    expect([...fills], `önizlemedeki ${expectedFill} zemini PDF'e çizilmemiş`).toContain(expectedFill);
    // Yuvarlatma kırpma yoluyla yapılır; hiç kırpma yoksa köşeler kare çıkmış demektir.
    expect(clipCount).toBeGreaterThan(0);
  } finally {
    await loadingTask.destroy();
  }
});
