import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { createSampleDocument } from "@/lib/defaults";
import {
  applyTemplate,
  createTemplateFromDocument,
  exportProject,
  exportTemplate,
  importProject,
  importTemplate,
} from "@/lib/packages";

describe("yerel proje paketleri", () => {
  it(".localcv dosyasını veri kaybetmeden geri yükler", () => {
    const document = createSampleDocument("en");
    const restored = importProject(exportProject(document));
    expect(restored).toEqual(document);
  });

  it("şablonu tur atlatır ve kişisel içerik taşımaz", () => {
    const document = createSampleDocument("tr");
    const template = createTemplateFromDocument(document, "ATS Tek Sütun");
    const restored = importTemplate(exportTemplate(template));
    expect(restored).toEqual(template);
    expect(restored.header.fields.every((field) => field.value === "")).toBe(true);
    expect(JSON.stringify(restored)).not.toContain("Ada Yılmaz");
  });

  it("şablonu uygularken mevcut içeriği korur", () => {
    const document = createSampleDocument("tr");
    const template = createTemplateFromDocument(document, "Kompakt");
    template.theme.baseFontSize = 9;
    template.page.columns = 2;

    const applied = applyTemplate(document, template);
    expect(applied.theme.baseFontSize).toBe(9);
    expect(applied.page.columns).toBe(2);
    // Deneyim kayıtları yerinde kalmalı.
    const experience = applied.blocks.find((block) => block.title === "Deneyim");
    expect(experience?.content.kind === "timeline" && experience.content.items.length).toBe(2);
  });

  it("arşiv dışına çıkan ve tanınmayan girdileri reddeder", () => {
    expect(() => importTemplate(zipSync({ "../secret": strToU8("x") }))).toThrow();
    expect(() => importProject(zipSync({ "resume.json": strToU8("{}") }))).toThrow();
    expect(() =>
      importProject(
        zipSync({
          "manifest.json": strToU8(JSON.stringify({ format: "localcv-project", version: 2 })),
          "resume.json": strToU8(JSON.stringify({ schemaVersion: 2, id: "" })),
        }),
      ),
    ).toThrow();
  });
});
