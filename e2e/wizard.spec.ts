import { expect, test } from "@playwright/test";

test("sihirbaz içeriği yedi adımda tamamlayıp tasarımı editöre bırakır", async ({ page }) => {
  await page.goto("/resumes");
  await page.getByRole("button", { name: "Yeni CV oluştur" }).click();

  await expect(page).toHaveURL(/\/builder\/wizard\/[^/]+$/);
  await expect(page.getByText("1 / 7", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Bu bölümü atla" }).click();
  await page.getByRole("button", { name: "Bu bölümü atla" }).click();
  await expect(page.getByRole("heading", { name: "Deneyim" })).toBeVisible();
  await expect(page.getByLabel("Neler yaptın?", { exact: false })).toBeVisible();
  await expect(page.getByText("Tarih, konum ve bağlantı", { exact: true })).toBeVisible();

  for (let step = 3; step < 7; step += 1) {
    await page.getByRole("button", { name: "Bu bölümü atla" }).click();
  }

  await expect(page.getByText("7 / 7", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Özet" })).toBeVisible();
  await expect(page.getByText("Tasarım", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "CV’yi hazırla" }).click();
  await expect(page.getByRole("heading", { name: "CV’n düzenlemeye hazır." })).toBeVisible();
});
