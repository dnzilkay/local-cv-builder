import { expect, test, type Locator } from "@playwright/test";

test("şablon küçük resimleri gerçek sayfayı ölçekler ve yetkinlik seviyesi çizmez", async ({ page }) => {
  await page.goto("/templates");

  const cards = page.locator("article.template-card");
  await expect(cards).toHaveCount(5);

  for (const card of await cards.all()) {
    const thumbnail = card.locator(".doc-thumb");
    const pageView = thumbnail.locator(":scope > .cv-pages > .cv-page").first();
    await expect(pageView).toBeVisible();
    await expect(thumbnail.locator(".cv-meter-step")).toHaveCount(0);
    await expect(thumbnail.locator(".cv-paragraph").first()).toHaveCSS("text-align", "left");

    const fitted = await thumbnail.evaluate((element) => {
      const page = element.querySelector<HTMLElement>(":scope > .cv-pages > .cv-page");
      if (!page) return false;
      const frame = element.getBoundingClientRect();
      const paper = page.getBoundingClientRect();
      return Math.abs(frame.width - paper.width) < 0.1 && Math.abs(frame.height - paper.height) < 0.1;
    });
    expect(fitted).toBe(true);
  }

  const corporate = cards.filter({ hasText: "Kurumsal" }).first();
  const thumbnailPage = corporate.locator(".doc-thumb > .cv-pages > .cv-page").first();
  await corporate.getByRole("button", { name: "Kurumsal şablonunu büyüt" }).click();
  const lightboxPage = page.locator(".lightbox .cv-page").first();
  await expect(lightboxPage).toBeVisible();

  const selectors = [".cv-header", ".cv-sidebar-band", ".cv-heading"];
  for (const selector of selectors) {
    const thumbnailBox = await normalizedBox(thumbnailPage, selector);
    const lightboxBox = await normalizedBox(lightboxPage, selector);
    expect(thumbnailBox).not.toBeNull();
    expect(lightboxBox).not.toBeNull();
    for (const key of ["left", "top", "width", "height"] as const) {
      // CSS `zoom` alt piksel yuvarlamasında 0.001 kadar oynayabilir; yerleşim
      // oranının iki ondalıkta eşleşmesi aynı sayfa geometrisini doğrular.
      expect(thumbnailBox![key]).toBeCloseTo(lightboxBox![key], 2);
    }
  }
});

test("CV'ler sayfası fotoğraflı şablonları gösterir ve büyütülmüş görünümle eşleştirir", async ({ page }) => {
  await page.goto("/resumes");
  await page.getByRole("button", { name: "Şablonları göster" }).click();
  await page.getByRole("tab", { name: /Fotoğraflı/ }).click();

  const cards = page.locator("article.template-card");
  await expect(cards).toHaveCount(5);
  for (const card of await cards.all()) {
    await expect(card.locator(".doc-thumb > .cv-pages .cv-photo").first()).toBeVisible();
    await expect(card.locator(".template-tags .tag-accent")).toHaveText("Fotoğraflı");
  }

  const corporate = cards.filter({ hasText: "Kurumsal" }).first();
  const thumbnailPage = corporate.locator(".doc-thumb > .cv-pages > .cv-page").first();
  await corporate.getByRole("button", { name: "Kurumsal şablonunu büyüt" }).click();
  const lightboxPage = page.locator(".lightbox .cv-page").first();
  await expect(lightboxPage).toBeVisible();

  for (const selector of [".cv-header", ".cv-sidebar-band", ".cv-photo"]) {
    const thumbnailBox = await normalizedBox(thumbnailPage, selector);
    const lightboxBox = await normalizedBox(lightboxPage, selector);
    expect(thumbnailBox).not.toBeNull();
    expect(lightboxBox).not.toBeNull();
    for (const key of ["left", "top", "width", "height"] as const) {
      expect(thumbnailBox![key]).toBeCloseTo(lightboxBox![key], 2);
    }
  }
});

async function normalizedBox(page: Locator, selector: string) {
  return page.evaluate((element, target) => {
    const node = element.querySelector<HTMLElement>(target);
    if (!node) return null;
    const paper = element.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    const ratio = (value: number) => Number(value.toFixed(3));
    return {
      left: ratio((box.left - paper.left) / paper.width),
      top: ratio((box.top - paper.top) / paper.height),
      width: ratio(box.width / paper.width),
      height: ratio(box.height / paper.height),
    };
  }, selector);
}
