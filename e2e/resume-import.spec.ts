import { expect, test } from "@playwright/test";

const resumeText = `Ada Yılmaz
Kıdemli Yazılım Mühendisi
ada@example.com
+90 555 000 00 00
İstanbul, Türkiye

PROFESYONEL ÖZET
Ölçeklenebilir ürünler geliştiren yazılım mühendisi.

İŞ DENEYİMİ
Kıdemli Yazılım Mühendisi
Northstar Labs
2022 - Devam
• Sayfa açılış süresini %28 azalttım.

YETKİNLİKLER
Web: TypeScript, React, Next.js`;

test("CV metnini dış servise göndermeden inceleyip düzenlenebilir belgeye dönüştürür", async ({ page }) => {
  await page.goto("/resumes");
  await page.getByRole("button", { name: "CV’yi getir" }).click();

  const dialog = page.getByRole("dialog", { name: "Mevcut CV’ni getir" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("textbox", { name: "CV metnini yapıştır" }).fill(resumeText);
  await dialog.getByRole("button", { name: "İçeriği incele" }).click();

  await expect(dialog.getByText("Ada Yılmaz", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Profesyonel Özet", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Deneyim", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Yetkinlikler", { exact: true })).toBeVisible();

  await dialog.getByRole("button", { name: "CV’yi oluştur" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/);
  await expect(page.locator(".editor-title strong")).toHaveText("Ada Yılmaz CV");
  await expect(page.getByRole("button", { name: /Kişisel bilgiler ve iletişim/ })).toContainText("3 alan");
  await expect(page.getByRole("button", { name: /Deneyim Zaman çizelgesi/ })).toBeVisible();

  await page.getByRole("link", { name: "CV’lerime dön" }).click();
  await expect(page.getByText("1 profil", { exact: true })).toBeVisible();
  await expect(page.getByText("Ada Yılmaz", { exact: true }).last()).toBeVisible();
});
