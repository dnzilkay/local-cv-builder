import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const externalResume = {
  $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
  basics: {
    name: "Jane Doe",
    label: "Platform Engineer",
    email: "jane@example.com",
    summary: "Güvenilir geliştirici platformları kuruyorum.",
  },
  work: [{ name: "Acme", position: "Engineer", startDate: "2022-04", highlights: ["Platform kurdum"] }],
  skills: [{ name: "Cloud", keywords: ["Kubernetes", "AWS"] }],
};

test("standart JSON Resume dosyasını içe ve dışa aktarır", async ({ page }, testInfo) => {
  await page.goto("/builder");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );

  const chooserPromise = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "JSON Resume içe aktar" }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles({
    name: "jane.resume.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(externalResume)),
  });

  await expect(page.getByRole("status")).toContainText(
    "“Platform Engineer CV” JSON Resume dosyasından içe aktarıldı.",
  );
  const row = page.locator(".document-row").filter({ hasText: "Platform Engineer CV" });
  await expect(row).toBeVisible();
  await row.locator("summary").click();

  const downloadPromise = page.waitForEvent("download");
  await row.getByRole("button", { name: "JSON Resume", exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("Platform_Engineer_CV.resume.json");
  const path = testInfo.outputPath("exported.resume.json");
  await download.saveAs(path);
  const exported = JSON.parse(await readFile(path, "utf8")) as Record<string, unknown>;

  expect(exported.$schema).toBe(
    "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
  );
  expect(exported.basics).toMatchObject({ name: "Jane Doe", label: "Platform Engineer" });
  expect(exported.work).toMatchObject([{ name: "Acme", position: "Engineer", startDate: "2022-04" }]);
  expect(exported["x-local-cv-builder"]).toMatchObject({ version: 1 });
});
