import { expect, test, type Page } from "@playwright/test";

test("Deniz İlkay örnekleri tüm şablonlarda tek sayfa kalır", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/templates");

  await expectAllCardsToBeOnePage(page, "sayfa");

  await page.getByRole("tab", { name: /Fotoğraflı/ }).click();
  await expectAllCardsToBeOnePage(page, "sayfa");

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expectAllCardsToBeOnePage(page, "page");

  await page.getByRole("tab", { name: /With photo/ }).click();
  await expectAllCardsToBeOnePage(page, "page");
});

test("Deniz İlkay persona önizlemeleri de tek sayfa kalır", async ({ page }) => {
  await page.goto("/resumes");
  await page.getByRole("button", { name: "Şablonları göster" }).click();

  await expectPersonaPreviewsToBeOnePage(page);

  await page.getByRole("tab", { name: /Fotoğraflı/ }).click();
  await expectPersonaPreviewsToBeOnePage(page);

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expectPersonaPreviewsToBeOnePage(page);
});

async function expectAllCardsToBeOnePage(page: Page, unit: "sayfa" | "page") {
  const cards = page.locator("article.template-card");
  await expect(cards).toHaveCount(5);
  const counts = cards.locator(".tag-page-count");
  await expect(counts).toHaveCount(5);
  await expect.poll(async () => counts.allTextContents(), { timeout: 30_000 }).toEqual(
    Array.from({ length: 5 }, () => `1 ${unit}`),
  );
}

async function expectPersonaPreviewsToBeOnePage(page: Page) {
  await expect(page.locator("article.template-card")).toHaveCount(5);
  await expect(page.locator("article.template-card .doc-thumb > .cv-pages > .cv-page")).toHaveCount(5);
}
