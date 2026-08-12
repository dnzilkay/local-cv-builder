import { expect, test } from "@playwright/test";

test("bölüm ekleme seçenekleri aynı düğmeyle ve Escape ile kapanır", async ({ page }) => {
  const browserErrors: string[] = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });

  await page.goto("/resumes");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );
  await page.getByRole("button", { name: "Şablonları göster" }).click();

  const atsTemplate = page.locator("article.template-card").filter({ hasText: "ATS Sade" });
  await atsTemplate.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/);

  await page.getByRole("button", { name: /Bölüm ekle$/ }).click();
  const options = page.getByLabel("Eklenebilecek bölümler");
  await expect(options).toBeVisible();
  await expect(page.getByRole("button", { name: /Bölüm ekle$/ })).toHaveAttribute("aria-expanded", "true");

  await page.getByRole("button", { name: /Bölüm ekle$/ }).click();
  await expect(options).toBeHidden();

  await page.getByRole("button", { name: /Bölüm ekle$/ }).click();
  await expect(options).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(options).toBeHidden();
  expect(browserErrors).toEqual([]);
});
