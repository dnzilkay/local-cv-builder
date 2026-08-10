import { expect, test, type Request } from "@playwright/test";

const privateMarker = "PRIVACY-CONTRACT-7F3A9C2D";

test("CV içeriğini cihazda tutar ve dış origin'e göndermeden PDF üretir", async ({ page }, testInfo) => {
  test.setTimeout(90_000);

  const baseUrl = String(testInfo.project.use.baseURL ?? "http://localhost:3000");
  const applicationOrigin = new URL(baseUrl).origin;
  const externalRequests = new Set<string>();
  const leakedRequests: string[] = [];

  page.on("request", (request) => inspectRequest(request, applicationOrigin, externalRequests, leakedRequests));

  await page.goto("/resumes");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some((database) => database.name === "local-cv-builder"),
  );
  await page.getByRole("button", { name: "Şablonları göster" }).click();

  const template = page.locator("article.template-card").first();
  await template.getByRole("button", { name: "Bu şablonla başla" }).click();
  await expect(page).toHaveURL(/\/builder\/[^/]+$/);

  await page.getByRole("button", { name: /Kişisel bilgiler ve iletişim/ }).click();
  await page.getByLabel("Ad soyad").fill(privateMarker);
  await expect(page.locator(".editor-title")).toContainText("Bu cihazda kaydedildi", { timeout: 15_000 });

  await page.reload();
  await page.getByRole("button", { name: /Kişisel bilgiler ve iletişim/ }).click();
  await expect(page.getByLabel("Ad soyad")).toHaveValue(privateMarker);

  const pdfButton = page.getByRole("button", { name: "PDF indir" });
  await expect(pdfButton).toBeEnabled({ timeout: 30_000 });
  const downloadPromise = page.waitForEvent("download");
  await pdfButton.click();
  await downloadPromise;
  await expect(page.locator(".status-banner")).toContainText(/PDF indirildi · \d+ sayfa/);

  expect(leakedRequests, "CV işaretçisi hiçbir ağ isteğine eklenmemeli").toEqual([]);
  expect([...externalRequests], "Uygulama akışı aynı origin dışına istek yapmamalı").toEqual([]);
});

function inspectRequest(
  request: Request,
  applicationOrigin: string,
  externalRequests: Set<string>,
  leakedRequests: string[],
) {
  const url = request.url();
  const protocol = new URL(url).protocol;
  if (protocol !== "http:" && protocol !== "https:") return;

  if (new URL(url).origin !== applicationOrigin) externalRequests.add(url);

  const requestText = [safeDecode(url), request.postData() ?? "", JSON.stringify(request.headers())]
    .join("\n")
    .toLocaleUpperCase("tr");
  if (requestText.includes(privateMarker)) leakedRequests.push(`${request.method()} ${url}`);
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
