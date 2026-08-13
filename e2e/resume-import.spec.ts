import { expect, test } from "@playwright/test";

const resumeText = `Deniz İlkay
Kıdemli Yazılım Mühendisi
deniz@example.com
+90 555 000 00 00
İstanbul, Türkiye

PROFESYONEL ÖZET
Ölçeklenebilir ürünler geliştiren yazılım mühendisi.

İŞ DENEYİMİ
Kıdemli Yazılım Mühendisi
Northstar Labs
Denizli
2022 - Devam
• Sayfa açılış süresini %28 azalttım.

YETKİNLİKLER
Web: TypeScript, React, Next.js`;

test("CV dosyasını dış servise göndermeden inceleyip düzenlenebilir belgeye dönüştürür", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mevcut CV’yi getir" }).click();

  const dialog = page.getByRole("dialog", { name: "Mevcut CV’ni getir" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "CV metnini yapıştır" })).toHaveCount(0);
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "deniz-ilkay-cv.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(resumeText),
  });

  await expect(dialog.getByLabel("Ad soyad")).toHaveValue("Deniz İlkay");
  await expect(dialog.getByLabel("Mesleki unvan")).toHaveValue("Kıdemli Yazılım Mühendisi");
  await expect(dialog.getByLabel("Alan türü 1")).toHaveValue("email");
  await expect(dialog.getByText("Profesyonel Özet", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Deneyim", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Yetkinlikler", { exact: true })).toBeVisible();

  await dialog.getByLabel("Ad soyad").fill("Deniz İlkay Demir");
  const experienceSection = dialog.locator(".resume-import-section-card").filter({ hasText: "Deneyim" });
  await experienceSection.getByText("Alanları kontrol et ve düzenle").click();
  await expect(experienceSection.getByRole("textbox", { name: "Konum", exact: true })).toHaveValue("Denizli");
  await expect(experienceSection.getByLabel("Konum yerleşimi")).toHaveValue("left");
  await experienceSection.getByLabel("Kurum").fill("Northstar Teknoloji");
  await dialog.getByRole("checkbox", { name: /Yetkinlikler/ }).uncheck();

  await dialog.getByRole("button", { name: "Şablon seç →" }).click();
  await expect(dialog.getByText("ATS Sade", { exact: true }).last()).toBeVisible();
  await expect(dialog).toHaveAttribute("data-step", "template");

  const templateLayout = await dialog.evaluate((element) => {
    const dialogBox = element.getBoundingClientRect();
    const gallery = element.querySelector<HTMLElement>(".template-gallery");
    const thumbnails = [...element.querySelectorAll<HTMLElement>(".template-card .doc-thumb")];
    const galleryBox = gallery?.getBoundingClientRect();

    return {
      dialogHeight: dialogBox.height,
      dialogWidth: dialogBox.width,
      thumbnails: thumbnails.map((thumbnail) => {
        const box = thumbnail.getBoundingClientRect();
        return {
          fullyVisible: Boolean(
            galleryBox &&
            box.left >= galleryBox.left - 1 &&
            box.right <= galleryBox.right + 1 &&
            box.top >= galleryBox.top - 1 &&
            box.bottom <= galleryBox.bottom + 1
          ),
          width: box.width,
        };
      }),
    };
  });

  expect(templateLayout.dialogWidth).toBeGreaterThanOrEqual(1100);
  expect(templateLayout.dialogHeight).toBeGreaterThanOrEqual(670);
  expect(templateLayout.thumbnails.length).toBeGreaterThanOrEqual(4);
  expect(templateLayout.thumbnails.every(({ fullyVisible }) => fullyVisible)).toBe(true);
  expect(templateLayout.thumbnails.every(({ width }) => width >= 190)).toBe(true);

  await dialog.getByRole("button", { name: "CV’yi oluştur" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/);
  await expect(page.locator(".editor-title strong")).toHaveText("Deniz İlkay Demir CV");
  await expect(page.getByRole("button", { name: /Kişisel bilgiler ve iletişim/ })).toContainText("Deniz İlkay Demir");
  await page.getByRole("button", { name: /Deneyim Zaman çizelgesi/ }).click();
  await expect(page.getByLabel("Kurum")).toHaveValue("Northstar Teknoloji");
  await expect(page.getByRole("button", { name: /Yetkinlikler/ })).toHaveCount(0);

  await page.getByRole("link", { name: "CV’lerime dön" }).click();
  await expect(page.getByText("1 profil", { exact: true })).toBeVisible();
  await expect(page.getByText("Deniz İlkay Demir", { exact: true }).last()).toBeVisible();
});

test("yalnızca eksik aktarım alanlarını gösterir ve düzeltildikçe hazır durumuna geçirir", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mevcut CV’yi getir" }).click();

  const dialog = page.getByRole("dialog", { name: "Mevcut CV’ni getir" });
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "eksik-egitim-cv.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(`Deniz İlkay\n\nEĞİTİM\nLisans`),
  });

  const educationSection = dialog.locator(".resume-import-section-card").filter({ hasText: "Eğitim" });
  await expect(educationSection.getByText("Kayıt 1: kurum bulunamadı.")).toBeVisible();
  await expect(educationSection.getByText("Kayıt 1: tarih bulunamadı.")).toBeVisible();
  await expect(educationSection.locator('[data-review="needed"]')).toHaveText("2 alanı kontrol et");

  await educationSection.getByText("Alanları kontrol et ve düzenle").click();
  await educationSection.getByLabel("Kurum").fill("Ankara Üniversitesi");
  await educationSection.getByLabel("Başlangıç").fill("2020");

  await expect(educationSection.locator(".resume-import-section-issues")).toHaveCount(0);
  await expect(educationSection.locator('[data-review="ready"]')).toHaveText("Hazır");
});
