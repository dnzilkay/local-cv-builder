import { writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

test("tarayıcı baskısında editörü gizleyip yalnızca CV sayfalarını basar", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 760, height: 900 });
  await page.goto("/resumes");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );
  await page.getByRole("button", { name: "Şablonları göster" }).click();

  const atsTemplate = page.locator("article.template-card").filter({ hasText: "ATS Sade" });
  await atsTemplate.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/);
  await expect(page.locator(".preview-pane")).toBeHidden();

  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".editor-topbar")).toBeHidden();
  await expect(page.locator(".editor-form-pane")).toBeHidden();
  await expect(page.locator(".preview-pane")).toBeVisible();
  await expect(page.locator(".cv-page").first()).toBeVisible();
  await expect(page.locator(".cv-page").first()).toHaveCSS("box-shadow", "none");
  await expect(page.locator(".cv-page").first()).toHaveCSS("zoom", "1");

  const previewPageCount = await page.locator(".cv-page").count();
  const bytes = await page.pdf({ printBackground: true, preferCSSPageSize: true });
  await writeFile(testInfo.outputPath("browser-print.pdf"), bytes);
  const loadingTask = getDocument({ data: new Uint8Array(bytes) });
  const pdf = await loadingTask.promise;

  try {
    expect(pdf.numPages).toBe(previewPageCount);
    const text = await extractText(pdf);
    expect(text).toContain("Ada Yılmaz");
    expect(text).not.toContain("PDF indir");
    expect(text).not.toContain("İçerik");
    expect(text).not.toContain("Tasarım");
  } finally {
    await loadingTask.destroy();
  }
});

async function extractText(pdf: Awaited<ReturnType<typeof getDocument>["promise"]>) {
  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(
      content.items
        .map((item) => ("str" in item ? item.str : ""))
        .filter(Boolean)
        .join(" "),
    );
  }
  return pages.join("\n");
}
