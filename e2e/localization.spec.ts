import { expect, test } from "@playwright/test";

test("İngilizce tercihini ana sayfadan editöre kadar korur", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Make your resume stand out. Keep your data with you.");

  await page.locator("header").getByRole("link", { name: "My resumes" }).click();
  await expect(page).toHaveURL(/\/resumes$/);
  await expect(page.getByRole("heading", { name: "Your resumes" })).toBeVisible();
  await page.getByRole("button", { name: "Show templates" }).click();
  await expect(page.getByLabel("Fill with sample content")).toBeChecked();

  const atsTemplate = page.locator("article.template-card").filter({ hasText: "ATS Simple" });
  await atsTemplate.getByRole("button", { name: "Start with this template" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/);

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Content" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Document and interface language")).toHaveValue("en");

  await page.getByRole("tab", { name: "Design" }).click();
  await expect(page.getByRole("heading", { name: "Quick appearance" })).toBeVisible();

  await page.getByRole("tab", { name: "Content" }).click();
  await page.getByRole("button", { name: /Personal and contact details/ }).click();
  await expect(page.getByRole("heading", { name: "Contact details" })).toBeVisible();

  await page.getByLabel("Document and interface language").selectOption("tr");
  await expect(page.getByRole("button", { name: "PDF indir" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
});

test("İngilizce ana sayfadaki yeni CV eylemi İngilizce editörü açar", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await page.getByRole("button", { name: "Create a new resume" }).first().click();

  await expect(page).toHaveURL(/\/builder\/[^/]+$/);
  await expect(page).not.toHaveURL(/\/builder\/wizard\//);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeVisible();
});
