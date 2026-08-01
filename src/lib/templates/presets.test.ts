import { describe, expect, it } from "vitest";
import { createSampleDocument } from "@/lib/defaults";
import { applyTemplate } from "@/lib/packages";
import { templatePackageSchema } from "@/lib/resume-schema";
import { builtInTemplates, findTemplate } from "@/lib/templates/presets";

describe("hazır şablonlar", () => {
  it("her şablon güncel şemadan geçer", () => {
    for (const locale of ["tr", "en"] as const) {
      for (const template of builtInTemplates(locale)) {
        const parsed = templatePackageSchema.safeParse(template);
        expect(parsed.success, `${locale}/${template.id}: ${parsed.error?.message ?? ""}`).toBe(true);
      }
    }
  });

  it("kimlikler benzersiz ve iki dilde eşit sayıda", () => {
    const tr = builtInTemplates("tr");
    const en = builtInTemplates("en");
    expect(tr).toHaveLength(9);
    expect(new Set(tr.map((template) => template.id)).size).toBe(tr.length);
    expect(en.map((template) => template.id)).toEqual(tr.map((template) => template.id));
  });

  it("hiçbir şablon bir diğerinin tipografi kopyası değil", () => {
    // Şablonları ayıran şey yalnızca punto değil; sayfanın kurgusu da farklı olmalı.
    const signatures = builtInTemplates("tr").map((template) =>
      [
        template.page.columns,
        template.theme.sidebarBackground ?? "none",
        template.theme.sidebarSide,
        template.theme.headingStyle,
        template.theme.headingAlign,
        template.theme.headingBackground,
        template.theme.nameCase,
        template.theme.contactLayout,
        template.theme.fontId,
        template.theme.dateAlign,
      ].join("|"),
    );
    expect(new Set(signatures).size).toBe(signatures.length);
  });

  it("yapısal seçeneklerin her biri en az bir şablonda kullanılır", () => {
    const all = builtInTemplates("tr");
    const used = {
      sidebarLeft: all.some((t) => t.theme.sidebarBackground && t.theme.sidebarSide === "left"),
      sidebarRight: all.some((t) => t.theme.sidebarBackground && t.theme.sidebarSide === "right"),
      centeredHeadings: all.some((t) => t.theme.headingAlign === "center"),
      filledHeadings: all.some((t) => t.theme.headingBackground),
      upperName: all.some((t) => t.theme.nameCase === "upper"),
      stackedContact: all.some((t) => t.theme.contactLayout === "stacked"),
      inlineDates: all.some((t) => t.theme.dateAlign === "inline"),
      serif: all.some((t) => t.theme.fontId === "source-serif-4"),
    };
    expect(Object.entries(used).filter(([, value]) => !value)).toEqual([]);
  });

  it("yan şerit yalnızca iki sütunlu şablonlarda tanımlanır", () => {
    for (const template of builtInTemplates("tr")) {
      if (template.theme.sidebarBackground) expect(template.page.columns).toBe(2);
    }
  });

  it("her şablonun adı, açıklaması ve en az dört bölümü var", () => {
    for (const template of builtInTemplates("tr")) {
      expect(template.name.length).toBeGreaterThan(2);
      expect(template.description?.length ?? 0).toBeGreaterThan(20);
      expect(template.blockOutline.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("iki sütunlu şablonlar bloklarını gerçekten sütunlara dağıtır", () => {
    for (const template of builtInTemplates("tr")) {
      if (template.page.columns !== 2) continue;
      const slots = new Set(template.blockOutline.map((outline) => outline.column));
      expect(slots.has("main")).toBe(true);
      expect(slots.has("side")).toBe(true);
    }
  });

  it("uygulandığında mevcut içerik korunur", () => {
    const document = createSampleDocument("tr");
    const experienceBefore = document.blocks.find((block) => block.title === "Deneyim");
    expect(experienceBefore?.content.kind).toBe("timeline");

    const applied = applyTemplate(document, findTemplate("tr", "two-column")!);
    const experienceAfter = applied.blocks.find((block) => block.title === "Deneyim");
    expect(experienceAfter?.content).toEqual(experienceBefore?.content);
    expect(applied.page.columns).toBe(2);
  });

  it("iskelette yeri olmayan bloklar iki sütunda sayfanın başına fırlamaz", () => {
    const document = createSampleDocument("tr");
    // "Projeler" iki sütunlu şablonun iskeletinde yok; kaybolmamalı ama
    // `full` kalıp sütunlardan önce akmamalı da.
    const applied = applyTemplate(document, findTemplate("tr", "two-column")!);
    const projects = applied.blocks.find((block) => block.title === "Projeler");
    expect(projects).toBeDefined();
    expect(projects?.column).toBe("main");
    expect(applied.blocks.every((block) => block.column !== "full")).toBe(true);
  });

  it("fotoğraflı şablon, yüklenmiş portre yokken portre uydurmaz", () => {
    const document = createSampleDocument("tr");
    const applied = applyTemplate(document, findTemplate("tr", "photo-modern")!);
    expect(applied.header.photo).toBeNull();
  });

  it("fotoğraflı şablon, mevcut portrenin yerleşimini günceller ama görseli korur", () => {
    const document = createSampleDocument("tr");
    const dataUrl = "data:image/jpeg;base64,AAAA";
    document.header.photo = { dataUrl, shape: "square", size: 20, position: "right" };

    const applied = applyTemplate(document, findTemplate("tr", "photo-modern")!);
    expect(applied.header.photo?.dataUrl).toBe(dataUrl);
    expect(applied.header.photo?.shape).toBe("circle");
    expect(applied.header.photo?.position).toBe("left");
  });

  it("bilinmeyen kimlik için null döner", () => {
    expect(findTemplate("tr", "yok-boyle-sablon")).toBeNull();
  });
});
