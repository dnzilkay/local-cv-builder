import { expect, test } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

test("bölümleri dokunmatik sürükleme tutamacıyla sıralar", async ({ page }) => {
  await page.goto("/resumes");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );
  await page.getByRole("button", { name: "Şablonları göster" }).click();

  const atsTemplate = page.locator("article.template-card").filter({ hasText: "ATS Sade" });
  await atsTemplate.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/);

  const rows = page.locator(".block-item[data-sort-list]");
  // Sıra testi bölüm sayısına bağlanmamalı: örnek belgeye bölüm eklendiğinde
  // sürükleme davranışı değişmediği hâlde test kırılıyordu.
  await expect(rows.nth(2)).toBeVisible();
  const titlesBefore = await rows.locator(".block-open strong").allInnerTexts();
  expect(titlesBefore.length).toBeGreaterThan(2);
  await rows.nth(2).scrollIntoViewIfNeeded();
  const sourceHandle = rows.nth(0).locator(".drag-handle");
  const sourceBox = await sourceHandle.boundingBox();
  const targetBox = await rows.nth(2).boundingBox();
  expect(sourceBox).not.toBeNull();
  expect(targetBox).not.toBeNull();
  if (!sourceBox || !targetBox) return;

  const session = await page.context().newCDPSession(page);
  const start = { x: sourceBox.x + sourceBox.width / 2, y: sourceBox.y + sourceBox.height / 2 };
  const target = { x: targetBox.x + targetBox.width / 2, y: targetBox.y + targetBox.height / 2 };

  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ ...start, id: 1 }],
  });
  await expect(rows.nth(0)).toHaveAttribute("data-dragging", "true");

  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ ...target, id: 1 }],
  });
  await expect(rows.nth(2)).toHaveAttribute("data-drop-target", "true");

  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  // İlk bölüm üçüncü sıraya taşınır: aradakiler bir yukarı kayar.
  await expect(rows.nth(0).locator(".block-open strong")).toHaveText(titlesBefore[1]);
  await expect(rows.nth(2).locator(".block-open strong")).toHaveText(titlesBefore[0]);
});
