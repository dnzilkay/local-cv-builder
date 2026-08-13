import { describe, expect, it } from "vitest";
import { personaForTemplate } from "@/components/editor/TemplatePreview";
import { createBlankDocument } from "@/lib/defaults";
import { buildAtoms } from "@/lib/layout/atoms";
import { findTemplate } from "@/lib/templates/presets";
import { shouldUseDocumentForTemplatePreview, templatePreviewSignalCount } from "@/lib/template-preview";
import { setContactValue, setSummary, updateTimelineItem } from "@/lib/wizard-document";

describe("şablon galerisi veri eşiği", () => {
  it("örnek CV atom kimliklerini sunucu ve istemci render'ları arasında sabit tutar", () => {
    const template = findTemplate("tr", "ats-single")!;
    const first = buildAtoms(personaForTemplate(template, "tr")).map((atom) => atom.id);
    const second = buildAtoms(personaForTemplate(template, "tr")).map((atom) => atom.id);

    expect(second).toEqual(first);
  });

  it("üç sinyalin altındaki belgede persona seçer", () => {
    const document = createBlankDocument("tr");
    document.header.fullName = "Deniz İlkay";

    expect(templatePreviewSignalCount(document)).toBe(1);
    expect(shouldUseDocumentForTemplatePreview(document)).toBe(false);
  });

  it("en az üç sinyalde kullanıcı belgesini seçer", () => {
    let document = createBlankDocument("tr");
    document.header.fullName = "Deniz İlkay";
    document = setContactValue(document, "email", "deniz@example.com");
    document = setSummary(document, "Kullanıcı ihtiyaçlarını ölçülebilir sonuçlara dönüştüren ve ürün ekipleriyle çalışan deneyimli bir yazılım mühendisiyim.");
    document = updateTimelineItem(document, "experience", 0, { title: "Mühendis", organization: "Örnek" });

    expect(templatePreviewSignalCount(document)).toBeGreaterThanOrEqual(3);
    expect(shouldUseDocumentForTemplatePreview(document)).toBe(true);
  });
});
