import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

type Scenario = {
  locale: "tr" | "en";
  template: string;
  columns: 1 | 2;
  longContent: boolean;
};

const scenarios: Scenario[] = [
  { locale: "tr", template: "ATS Sade", columns: 1, longContent: true },
  { locale: "en", template: "Modern", columns: 1, longContent: false },
  { locale: "tr", template: "Kurumsal", columns: 2, longContent: true },
  { locale: "tr", template: "Profesyonel Gri", columns: 1, longContent: false },
  { locale: "en", template: "Classic", columns: 1, longContent: false },
];

for (const scenario of scenarios) {
  test(`${scenario.locale}/${scenario.template}: PDF taşma ve sayfa kırılması kalite kontrolü`, async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    await openTemplate(page, scenario);

    if (scenario.longContent) await addLongSummary(page, scenario.locale);

    await expect(page.locator(".cv-page").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".overflow-hint.unsafe")).toHaveCount(0);
    const pageCount = expect.poll(() => page.locator(".cv-page").count(), { timeout: 30_000 });
    if (scenario.longContent) await pageCount.toBeGreaterThan(1);
    else await pageCount.toBeGreaterThanOrEqual(1);

    const preview = await inspectPreviewGeometry(page);
    expect(preview.slots, "önizleme beklenen sütun sayısını göstermiyor").toBe(scenario.columns);
    expect(preview.outside, "önizlemede sayfa sınırını aşan içerik var").toEqual([]);
    expect(preview.overlaps, "önizlemede üst üste binen içerik atomları var").toEqual([]);

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: scenario.locale === "tr" ? "PDF indir" : "Download PDF" }).click();
    const download = await downloadPromise;
    const pdfPath = testInfo.outputPath(`${scenario.locale}-${scenario.template.toLocaleLowerCase("en").replaceAll(" ", "-")}.pdf`);
    await download.saveAs(pdfPath);

    const loadingTask = getDocument({ data: new Uint8Array(await readFile(pdfPath)) });
    const pdf = await loadingTask.promise;
    try {
      expect(pdf.numPages).toBe(preview.pages);
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const pdfPage = await pdf.getPage(pageNumber);
        const [, , width, height] = pdfPage.view;
        const content = await pdfPage.getTextContent();
        const textItems = content.items.filter((item) => "str" in item && item.str.trim());

        expect(textItems.length, `PDF ${pageNumber}. sayfa boş kalmış`).toBeGreaterThan(0);
        for (const item of textItems) {
          if (!("str" in item)) continue;
          const x = item.transform[4];
          const baseline = item.transform[5];
          expect(x, `PDF metni sol kenarın dışında: ${item.str}`).toBeGreaterThanOrEqual(-0.5);
          expect(x + item.width, `PDF metni sağ kenardan taşıyor: ${item.str}`).toBeLessThanOrEqual(width + 0.5);
          expect(baseline, `PDF metni alt kenarın dışında: ${item.str}`).toBeGreaterThanOrEqual(-0.5);
          expect(baseline + item.height, `PDF metni üst kenardan taşıyor: ${item.str}`).toBeLessThanOrEqual(height + 0.5);
        }
      }
    } finally {
      await loadingTask.destroy();
    }
  });
}

async function openTemplate(page: Page, scenario: Scenario) {
  await page.goto("/templates");
  if (scenario.locale === "en") await page.getByRole("button", { name: "EN", exact: true }).click();

  const card = page.locator("article.template-card").filter({ hasText: scenario.template }).first();
  await expect(card).toBeVisible();
  await card
    .getByRole("button", { name: scenario.locale === "tr" ? "Bu şablonla başla" : "Start with this template" })
    .click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/, { timeout: 20_000 });
}

async function addLongSummary(page: Page, locale: Scenario["locale"]) {
  const marker = locale === "tr" ? "TURKCE_UZUN_ICERIK" : "ENGLISH_LONG_CONTENT";
  const pieces = Array.from({ length: 700 }, (_, index) => `${locale === "tr" ? "parca" : "piece"}${index.toString().padStart(4, "0")}`);
  const summary = [marker, ...pieces, `${marker}_BITIS`].join(" ");

  await page.getByRole("button", { name: locale === "tr" ? /Profesyonel Özet/ : /Professional Summary/ }).click();
  await page
    .getByPlaceholder(locale === "tr" ? "Boş satır bırakarak yeni paragraf başlatabilirsin." : "Leave a blank line to start a new paragraph.")
    .fill(summary);
}

async function inspectPreviewGeometry(page: Page) {
  return page.locator(".cv-pages").evaluate((root) => {
    const outside: string[] = [];
    const overlaps: string[] = [];
    const pages = Array.from(root.querySelectorAll<HTMLElement>(".cv-page"));
    const slots = new Set<string>();

    pages.forEach((pageElement, pageIndex) => {
      const pageBox = pageElement.getBoundingClientRect();
      const byColumn = new Map<string, Array<{ id: string; top: number; bottom: number }>>();

      for (const column of pageElement.querySelectorAll<HTMLElement>(".cv-column")) {
        const slot = column.dataset.slot ?? "unknown";
        if (slot !== "full") slots.add(slot);
        const atoms = Array.from(column.querySelectorAll<HTMLElement>(":scope > .cv-placed"));
        for (const atom of atoms) {
          const box = atom.getBoundingClientRect();
          const id = atom.dataset.blockId ?? "unknown";
          if (
            box.left < pageBox.left - 1 ||
            box.right > pageBox.right + 1 ||
            box.top < pageBox.top - 1 ||
            box.bottom > pageBox.bottom + 1
          ) outside.push(`${pageIndex + 1}/${slot}/${id}`);
          const list = byColumn.get(slot) ?? [];
          list.push({ id, top: box.top, bottom: box.bottom });
          byColumn.set(slot, list);
        }
      }

      for (const [slot, atoms] of byColumn) {
        atoms.sort((a, b) => a.top - b.top);
        for (let index = 1; index < atoms.length; index += 1) {
          if (atoms[index].top < atoms[index - 1].bottom - 1) {
            overlaps.push(`${pageIndex + 1}/${slot}/${atoms[index - 1].id}->${atoms[index].id}`);
          }
        }
      }
    });

    return {
      pages: pages.length,
      slots: slots.has("main") && slots.has("side") ? 2 : 1,
      outside,
      overlaps,
    };
  });
}
