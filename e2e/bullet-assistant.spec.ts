import { expect, test } from "@playwright/test";

test("deneyim maddesine yalnızca kullanıcı fiil seçtiğinde başlangıç ekler", async ({ page }) => {
  await page.goto("/builder");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );

  const atsTemplate = page.locator("article.template-card").filter({ hasText: "ATS Sade" });
  await atsTemplate.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/);

  await page.getByRole("button", { name: /Deneyim Zaman çizelgesi/ }).click();
  const firstEntry = page.locator("article.item-card").first();
  const bullets = firstEntry.getByLabel("Maddeler · her satır bir madde");
  const initialValue = await bullets.inputValue();

  await firstEntry.getByText("Madde yardımcısı", { exact: true }).click();
  await expect(bullets).toHaveValue(initialValue);
  await firstEntry.getByRole("button", { name: "İyileştirdim ile madde başlat" }).click();
  await expect(bullets).toHaveValue(`${initialValue}\nİyileştirdim `);
  await expect(page.locator(".cv-page .cv-bullet-text").filter({ hasText: "İyileştirdim" })).toHaveCount(1);
});
