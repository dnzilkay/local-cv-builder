import { expect, test } from "@playwright/test";

test("destek footer'ı doğru bildirim kanallarını sunar ve dil tercihini izler", async ({ page }) => {
  await page.goto("/");

  const footer = page.locator("footer.app-footer");
  await expect(footer.getByRole("link", { name: "Hata bildir" })).toHaveAttribute(
    "href",
    /issues\/new\?template=bug_report\.yml$/,
  );
  await expect(footer.getByRole("link", { name: "Özellik öner" })).toHaveAttribute(
    "href",
    /issues\/new\?template=feature_request\.yml$/,
  );
  await expect(footer.getByRole("link", { name: "Güvenlik açığı bildir" })).toHaveAttribute(
    "href",
    /security\/advisories\/new$/,
  );
  await expect(footer.getByRole("link", { name: /github\.com\/dnzilkay/ })).toBeVisible();

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(footer.getByRole("link", { name: "Report a bug" })).toBeVisible();

  await page.goto("/templates");
  await expect(page.locator("footer.app-footer").getByRole("link", { name: "Report a bug" })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/privacy");
  await expect(page.locator("footer.app-footer").getByRole("link", { name: "Hata bildir" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
