import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

test("iletişim ikonlarını önizleme ve PDF'e metin katmanını bozmadan taşır", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto("/resumes");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );
  await page.getByRole("button", { name: "Şablonları göster" }).click();

  const atsTemplate = page.locator("article.template-card").filter({ hasText: "ATS Sade" });
  await atsTemplate.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/);

  const previewIcons = page.locator(".cv-page .cv-contact-icon");
  await expect(previewIcons).toHaveCount(5);
  await page.getByRole("button", { name: /Kişisel bilgiler ve iletişim/ }).click();
  await page.locator(".meta-item[data-active]").getByRole("button", { name: "Düzenle" }).click();
  await page.locator("details.header-settings").evaluate((element) => {
    (element as HTMLDetailsElement).open = true;
  });
  const iconToggle = page.getByLabel("İletişim ikonlarını göster");
  await expect(iconToggle).toBeChecked();
  await iconToggle.uncheck();
  await expect(previewIcons).toHaveCount(0);
  await iconToggle.check();
  await expect(previewIcons).toHaveCount(5);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF indir" }).click();
  const download = await downloadPromise;
  const pdfPath = testInfo.outputPath("iletisim-ikonlari.pdf");
  await download.saveAs(pdfPath);

  const loadingTask = getDocument({ data: new Uint8Array(await readFile(pdfPath)) });
  const pdf = await loadingTask.promise;
  try {
    const firstPage = await pdf.getPage(1);
    const content = await firstPage.getTextContent();
    const text = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean)
      .join(" ");
    expect(text).toContain("ada@example.com");
    expect(text).toContain("linkedin.com/in/adayilmaz");
    expect(text).toContain("github.com/adayilmaz");
  } finally {
    await loadingTask.destroy();
  }
});
