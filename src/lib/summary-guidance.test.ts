import { describe, expect, it } from "vitest";
import { createBlankDocument, createSampleDocument } from "@/lib/defaults";
import { buildSummaryGuidance } from "@/lib/summary-guidance";
import { getTimelineItems, setSkillGroup } from "@/lib/wizard-document";

describe("özet rehberi", () => {
  it("CV'deki rol, yetkinlik ve sonucu gerçek bir öneriye dönüştürür", () => {
    let document = createBlankDocument("tr");
    document.targetRole = "Ürün Tasarımcısı";
    document = setSkillGroup(document, "Araçlar", ["Figma", "Kullanıcı Araştırması", "Miro"]);
    getTimelineItems(document, "experience")[0].highlights = [
      "Tasarım sistemini yeniledim",
      "Görev tamamlama oranını %18 artırdım",
    ];

    expect(buildSummaryGuidance(document)).toEqual({
      role: "Ürün Tasarımcısı",
      skills: ["Figma", "Kullanıcı Araştırması"],
      result: "Görev tamamlama oranını %18 artırdım",
      suggestion: "Ürün Tasarımcısı olarak Figma ve Kullanıcı Araştırması alanlarında deneyimliyim. Görev tamamlama oranını %18 artırdım.",
    });
  });

  it("İngilizce CV için İngilizce başlangıç üretir", () => {
    const guidance = buildSummaryGuidance(createSampleDocument("en"));
    expect(guidance.suggestion).toContain("I am a Software Developer");
  });

  it("henüz veri yoksa sahte bir örnek üretmez", () => {
    expect(buildSummaryGuidance(createBlankDocument("tr")).suggestion).toBe("");
  });
});
