import { describe, expect, it } from "vitest";
import { defaultPage, defaultTheme } from "@/lib/defaults";
import { fitToPages } from "@/lib/layout/fit";

const base = { theme: defaultTheme, page: defaultPage };

describe("fitToPages", () => {
  it("zaten sığan içerikte hiçbir şeyi değiştirmez", () => {
    const result = fitToPages({ ...base, totalUsed: 600, allowed: 750 });
    expect(result.changed).toBe(false);
    expect(result.fullyFits).toBe(true);
    expect(result.theme).toEqual({});
  });

  it("hafif taşmada tipografiyi orantılı küçültür", () => {
    const result = fitToPages({ ...base, totalUsed: 800, allowed: 750 });
    expect(result.changed).toBe(true);
    expect(result.fullyFits).toBe(true);
    expect(result.theme.baseFontSize!).toBeLessThan(defaultTheme.baseFontSize);
    expect(result.theme.lineHeight!).toBeLessThan(defaultTheme.lineHeight);
  });

  it("tek turda %15'ten fazla küçültmez ve bunu bildirir", () => {
    const result = fitToPages({ ...base, totalUsed: 1500, allowed: 750 });
    expect(result.fullyFits).toBe(false);
    // 0.85 alt sınırı: 10 pt → 8.5 pt
    expect(result.theme.baseFontSize).toBe(8.5);
  });

  it("okunurluk alt sınırlarının altına inmez", () => {
    const tiny = { ...defaultTheme, baseFontSize: 8.5, lineHeight: 1.12, sectionGap: 4, itemGap: 2 };
    const result = fitToPages({ theme: tiny, page: defaultPage, totalUsed: 2000, allowed: 750 });
    expect(result.theme.baseFontSize).toBe(8.5);
    expect(result.theme.lineHeight).toBe(1.12);
    expect(result.theme.sectionGap).toBe(4);
  });

  it("belirgin taşmada kenar boşluklarını da daraltır", () => {
    const result = fitToPages({ ...base, totalUsed: 1000, allowed: 750 });
    expect(result.page.margins).toBeDefined();
    expect(result.page.margins!.top).toBeLessThan(defaultPage.margins.top);
    expect(result.page.margins!.top).toBeGreaterThanOrEqual(12);
  });

  it("geçersiz ölçümlerde sessizce hiçbir şey yapmaz", () => {
    expect(fitToPages({ ...base, totalUsed: 0, allowed: 750 }).changed).toBe(false);
    expect(fitToPages({ ...base, totalUsed: 800, allowed: 0 }).changed).toBe(false);
  });
});
