import { describe, expect, it } from "vitest";
import { calculateAts, normalizeText, tokenize } from "@/lib/ats";
import { createSampleDocument } from "@/lib/defaults";

describe("ATS scoring", () => {
  it("normalizes Turkish characters deterministically", () => {
    expect(normalizeText("İŞ Geliştirme, Ölçek")).toBe("is gelistirme olcek");
    expect(tokenize("React ve TypeScript ile React", "tr")).toEqual(["react", "typescript"]);
    expect(tokenize("Node.js ve Kubernetes.", "tr")).toEqual(["node.js", "kubernetes"]);
  });

  it("returns explainable weighted subscores", () => {
    const document = createSampleDocument("tr");
    document.jobDescription = "React TypeScript Python ürün geliştirme";
    const result = calculateAts(
      document,
      "Deniz İlkay Profesyonel Özet Deneyim Eğitim Projeler Yetkinlikler Diller React TypeScript Python ürün geliştirme",
    );
    expect(result.overall).toBe(
      Math.round(result.parseability * 0.4 + result.content * 0.25 + result.match * 0.35),
    );
    // Eşleşme artık kanonik yazımı taşır; kullanıcıya gösterilen etiket de budur.
    expect(result.matchedKeywords).toContain("React");
    expect(result.issues.every((item) => Boolean(item.message))).toBe(true);
  });

  it("PDF üretilmeden ayrıştırılabilirliği sıfır sayar ve nedenini söyler", () => {
    const document = createSampleDocument("tr");
    const result = calculateAts(document, "");
    expect(result.parseability).toBe(0);
    expect(result.issues.some((item) => item.category === "parseability")).toBe(true);
  });

  it("PDF doğrulamasından sonra içerik değiştiğinde güncel olmayan çıktıyı kullanmaz", () => {
    const document = createSampleDocument("tr");
    const result = calculateAts(document, "", document.jobDescription, "stale");
    expect(result.parseability).toBe(0);
    expect(result.issues.some((item) => item.message.includes("son PDF doğrulamasından sonra değişti"))).toBe(true);
  });

  it("iki sütunlu düzeni yerleşim riski olarak bildirir", () => {
    const document = createSampleDocument("tr");
    document.page = { ...document.page, columns: 2 };
    const result = calculateAts(document, "");
    expect(result.issues.some((item) => item.category === "layout")).toBe(true);
  });

  it("gizli blokları metne katmaz", () => {
    const document = createSampleDocument("tr");
    const skills = document.blocks.find((block) => block.title === "Yetkinlikler");
    expect(skills).toBeDefined();
    const before = calculateAts(document, "").content;
    skills!.visible = false;
    const after = calculateAts(document, "");
    expect(after.matchedKeywords).not.toContain("TypeScript");
    expect(after.content).toBeLessThanOrEqual(before);
  });
});
