import { expect, test } from "@playwright/test";

test("eksik ATS anahtar kelimesini tek tıkla yetkinliklere ekler", async ({ page }) => {
  await page.goto("/builder");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );

  const atsTemplate = page.locator("article.template-card").filter({ hasText: "ATS Sade" });
  await atsTemplate.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/, { timeout: 15_000 });

  await page.getByRole("tab", { name: /^ATS/ }).click();
  await page.getByLabel("Hedef iş ilanı").fill("Kubernetes");

  const addKeyword = page.getByRole("button", { name: "Kubernetes yetkinliklere ekle" });
  await expect(addKeyword).toBeVisible();
  await addKeyword.click();

  await expect(addKeyword).toHaveCount(0);
  await expect(page.locator(".status-banner")).toContainText(
    "“Kubernetes” Anahtar Yetkinlikler grubuna eklendi.",
  );
  await expect(page.locator(".cv-page")).toContainText("Kubernetes");
});
