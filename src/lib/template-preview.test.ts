import { describe, expect, it } from "vitest";
import { createBlankDocument } from "@/lib/defaults";
import { shouldUseDocumentForTemplatePreview, templatePreviewSignalCount } from "@/lib/template-preview";
import { setContactValue, setSummary, updateTimelineItem } from "@/lib/wizard-document";

describe("şablon galerisi veri eşiği", () => {
  it("üç sinyalin altındaki belgede persona seçer", () => {
    const document = createBlankDocument("tr");
    document.header.fullName = "Ada Yılmaz";

    expect(templatePreviewSignalCount(document)).toBe(1);
    expect(shouldUseDocumentForTemplatePreview(document)).toBe(false);
  });

  it("en az üç sinyalde kullanıcı belgesini seçer", () => {
    let document = createBlankDocument("tr");
    document.header.fullName = "Ada Yılmaz";
    document = setContactValue(document, "email", "ada@example.com");
    document = setSummary(document, "Kullanıcı ihtiyaçlarını ölçülebilir sonuçlara dönüştüren ve ürün ekipleriyle çalışan deneyimli bir yazılım mühendisiyim.");
    document = updateTimelineItem(document, "experience", 0, { title: "Mühendis", organization: "Örnek" });

    expect(templatePreviewSignalCount(document)).toBeGreaterThanOrEqual(3);
    expect(shouldUseDocumentForTemplatePreview(document)).toBe(true);
  });
});

