import { expect, test } from "@playwright/test";

test("sihirbaz içeriği yedi adımda tamamlayıp tasarımı editöre bırakır", async ({ page }) => {
  await page.goto("/resumes");
  await page.getByRole("button", { name: "Yeni CV oluştur" }).click();

  await expect(page).toHaveURL(/\/builder\/wizard\/[^/]+$/);
  await expect(page.getByText("1 / 7", { exact: true })).toBeVisible();

  await page.getByLabel("İlan metni").fill(`Aranan nitelikler
Docker ve kod inceleme deneyimi.`);
  await page.getByRole("button", { name: "Bu bölümü atla" }).click();
  await page.getByRole("button", { name: "Bu bölümü atla" }).click();
  await expect(page.getByRole("heading", { name: "Deneyim" })).toBeVisible();
  await expect(page.getByLabel("Neler yaptın?", { exact: false })).toBeVisible();
  await expect(page.getByText("Tarih, konum ve bağlantı", { exact: true })).toBeVisible();
  await page.getByText("Tarih, konum ve bağlantı", { exact: true }).click();
  await expect(page.getByLabel("Başlangıç · Ay", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Bu bölümü atla" }).click();
  await page.getByRole("button", { name: "Bu bölümü atla" }).click();
  await expect(page.getByRole("heading", { name: "Yetkinlikler" })).toBeVisible();

  const tools = page.getByLabel("Araçlar", { exact: true });
  await tools.fill("type");
  await expect(page.getByRole("button", { name: "TypeScript önerisini ekle" })).toBeVisible();
  await tools.press("Enter");
  await expect(page.getByRole("button", { name: "TypeScript yetkinliğini kaldır" })).toBeVisible();

  await tools.fill("makine");
  await expect(page.getByRole("button", { name: "Makine Öğrenmesi önerisini ekle" })).toBeVisible();
  await tools.press("Enter");
  await expect(page.getByRole("button", { name: "Makine Öğrenmesi yetkinliğini kaldır" })).toBeVisible();

  await tools.fill("Özel analiz aracı");
  await expect(page.getByText("Önerilerde yok; Enter ile yine ekleyebilirsin.")).toBeVisible();
  await tools.press("Enter");
  await expect(page.getByText("Öneriler dışında eklediklerin", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Özel analiz aracı yetkinliğini kaldır" })).toBeVisible();

  await page.getByRole("button", { name: "+ Docker" }).click();
  await page.getByRole("button", { name: "+ Kod İnceleme" }).click();
  await expect(page.getByRole("button", { name: "Docker yetkinliğini kaldır" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Kod İnceleme yetkinliğini kaldır" })).toBeVisible();
  await expect(page.getByText("İlandan", { exact: true })).toHaveCount(0);

  for (let step = 5; step < 7; step += 1) {
    await page.getByRole("button", { name: "Bu bölümü atla" }).click();
  }

  await expect(page.getByText("7 / 7", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Özet" })).toBeVisible();
  await expect(page.getByText("Tasarım", { exact: true })).toHaveCount(0);
  await expect(page.getByText("İskelet", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Özetini üç kısa parçayla kur", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Bu öneriyi kullan" }).click();
  await expect(page.getByLabel("Profesyonel özet")).toHaveValue(/TypeScript/);

  await page.getByRole("button", { name: "CV’yi hazırla" }).click();
  await expect(page.getByRole("heading", { name: "CV’n düzenlemeye hazır." })).toBeVisible();
});
