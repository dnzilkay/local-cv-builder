import { expect, test } from "@playwright/test";

const publicRoutes = ["/", "/templates", "/privacy"];

test.skip(!process.env.DEPLOYMENT_SMOKE, "Yalnızca gerçek deployment URL'sinde çalışır.");

test("preview temel sayfaları, metadata ve güvenlik başlıklarını doğru sunar", async ({ page, request }, testInfo) => {
  const baseUrl = String(testInfo.project.use.baseURL ?? "http://localhost:3000");
  const expectedSiteUrl = new URL(process.env.EXPECTED_SITE_URL ?? baseUrl);

  for (const route of publicRoutes) {
    const response = await request.get(route);
    expect(response.status(), `${route} HTTP 200 dönmeli`).toBe(200);
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response.headers()["x-frame-options"]).toBe("SAMEORIGIN");
    expect(response.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(response.headers()["permissions-policy"]).toContain("camera=()");
  }

  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    expectedSiteUrl.origin,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/opengraph-image/);

  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain(new URL("/sitemap.xml", expectedSiteUrl).toString());

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain(new URL("/", expectedSiteUrl).toString());

  const manifestResponse = await request.get("/manifest.webmanifest");
  expect(manifestResponse.status()).toBe(200);
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({ name: "Local CV Builder", display: "standalone", start_url: "/" });
  for (const icon of manifest.icons as Array<{ src: string }>) {
    expect((await request.get(icon.src)).status(), `${icon.src} erişilebilir olmalı`).toBe(200);
  }

  for (const route of ["/llms.txt", "/llms-full.txt", "/opengraph-image", "/sw.js"]) {
    expect((await request.get(route)).status(), `${route} HTTP 200 dönmeli`).toBe(200);
  }

  const serviceWorker = await request.get("/sw.js");
  expect(serviceWorker.headers()["cache-control"]).toContain("max-age=0");
});
