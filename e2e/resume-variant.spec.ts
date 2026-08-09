import { expect, test } from "@playwright/test";

test("mevcut CV'yi koruyup ilana özel bağımsız bir varyant oluşturur", async ({ page }) => {
  await page.goto("/resumes");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );
  await page.getByRole("button", { name: "Şablonları göster" }).click();

  const atsTemplate = page.locator("article.template-card").filter({ hasText: "ATS Sade" });
  await atsTemplate.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/);

  await page.getByRole("link", { name: "CV’lerime dön" }).click();
  const sourceRow = page.locator(".document-row").filter({ hasText: "Yazılım Mühendisi CV" });
  await expect(sourceRow).toBeVisible();
  await sourceRow.locator("summary").click();
  await sourceRow.getByRole("button", { name: "İlana uyarla" }).click();

  const dialog = page.getByRole("dialog", { name: "CV varyantı oluştur" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Yeni CV adı").fill("Backend CV — Acme");
  await dialog.getByLabel("Hedef pozisyon").fill("Backend Engineer");
  await dialog.getByLabel("Hedef iş ilanı").fill("Kubernetes ve PostgreSQL deneyimi");
  await dialog.getByRole("button", { name: "Varyantı oluştur" }).click();

  await expect(page).toHaveURL(/\/builder\/[^/]+$/);
  await expect(page.locator(".editor-title strong")).toHaveText("Backend CV — Acme");
  await page.getByRole("tab", { name: /^ATS/ }).click();
  await expect(page.getByLabel("Hedef iş ilanı")).toHaveValue("Kubernetes ve PostgreSQL deneyimi");

  await page.getByRole("link", { name: "CV’lerime dön" }).click();
  await expect(page.locator(".document-row")).toHaveCount(2);
  await expect(page.getByText("Yazılım Mühendisi CV", { exact: true })).toBeVisible();
  await expect(page.getByText("Backend CV — Acme", { exact: true })).toBeVisible();
});
