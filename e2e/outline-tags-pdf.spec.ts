import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";

/**
 * Modern şablon yetkinlikleri dolu çip değil, ince çerçeveli etiket olarak
 * gösterir. Kenarlık metin katmanına girmez; PDF'e taşınmazsa önizleme ile
 * indirilen belge ayrışır.
 *
 * Sabit bir renge bağlanmak yerine önizlemenin hesaplanmış kenarlık rengini
 * okur ve PDF çizim komutlarında aynı rengi ararız.
 */
test("çerçeveli yetkinlik etiketlerini PDF'e taşır", async ({ page }, testInfo) => {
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

  const tags = page.locator('.cv-page .cv-tags[data-style="outline"] .cv-tag');
  await expect(tags.first()).toBeVisible({ timeout: 15_000 });

  /** Önizlemedeki kenarlığı PDF'in kullandığı `#rrggbb` yazımına çevirir. */
  const expectedStroke = await tags.first().evaluate((element) => {
    const parsed = getComputedStyle(element)
      .borderTopColor.match(/[\d.]+/g)!
      .slice(0, 3)
      .map(Number);
    // `rgb()` 0–255, `color(srgb …)` 0–1 verir; ikisini de aynı ölçeğe getir.
    const scale = parsed.some((channel) => channel > 1) ? 1 : 255;
    return `#${parsed.map((c) => Math.round(c * scale).toString(16).padStart(2, "0")).join("")}`;
  });

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF indir" }).click();
  const download = await downloadPromise;
  const pdfPath = testInfo.outputPath("cerceveli-etiketler.pdf");
  await download.saveAs(pdfPath);

  const loadingTask = getDocument({ data: new Uint8Array(await readFile(pdfPath)) });
  const pdf = await loadingTask.promise;
  try {
    const firstPage = await pdf.getPage(1);
    const operators = await firstPage.getOperatorList();

    const strokes = new Set<string>();
    for (let index = 0; index < operators.fnArray.length; index += 1) {
      const fn = operators.fnArray[index];
      if (fn === OPS.setStrokeRGBColor) {
        strokes.add(String(operators.argsArray[index][0]).toLowerCase());
      }
    }

    expect(
      [...strokes],
      `önizlemedeki ${expectedStroke} etiket kenarlığı PDF'e çizilmemiş`,
    ).toContain(expectedStroke);
  } finally {
    await loadingTask.destroy();
  }
});
