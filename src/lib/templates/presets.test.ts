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
    expect(tr).toHaveLength(10);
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
        template.theme.headerBand ?? "none",
        template.theme.headingAccentBar,
        template.theme.timelineMarker,
        template.header.photo ? `${template.header.photo.position}-${template.header.photo.shape}` : "none",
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
      headerBand: all.some((t) => t.theme.headerBand),
      accentBar: all.some((t) => t.theme.headingAccentBar),
      timelineLine: all.some((t) => t.theme.timelineMarker === "line"),
      darkSidebar: all.some((t) => t.theme.sidebarTextColor),
    };
    expect(Object.entries(used).filter(([, value]) => !value)).toEqual([]);
  });

  it("galeri altı fotoğrafsız ve dört fotoğraflı şablona ayrılır", () => {
    const withoutPhoto = builtInTemplates("tr").filter((template) => !template.header.photo);
    const withPhoto = builtInTemplates("tr").filter((template) => template.header.photo);
    expect(withoutPhoto).toHaveLength(6);
    expect(withPhoto).toHaveLength(4);
    // Hepsi aynı yerde aynı biçimde duran portreler olmamalı.
    const placements = new Set(
      withPhoto.map((t) => `${t.header.photo!.position}-${t.header.photo!.shape}`),
    );
    expect(placements.size).toBeGreaterThanOrEqual(3);
  });

  it("koyu yan şeritte metin rengi tanımlanır", () => {
    for (const template of builtInTemplates("tr")) {
      // Okunurluk: koyu bir şeride koyu metin bırakılamaz.
      if (template.theme.sidebarTextColor) expect(template.theme.sidebarBackground).toBeTruthy();
    }
  });

  it("bant kullanan şablon bant metni rengini de tanımlar", () => {
    for (const template of builtInTemplates("tr")) {
      if (template.theme.headerBand) expect(template.theme.headerBandTextColor).toBeTruthy();
    }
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

    const applied = applyTemplate(document, findTemplate("tr", "corporate")!);
    const experienceAfter = applied.blocks.find((block) => block.title === "Deneyim");
    expect(experienceAfter?.content).toEqual(experienceBefore?.content);
    expect(applied.page.columns).toBe(2);
  });

  it("şablon uygulamak bölüm sırasını ve sayısını değiştirmez", () => {
    const document = createSampleDocument("tr");
    const orderBefore = document.blocks.map((block) => block.id);
    const applied = applyTemplate(document, findTemplate("tr", "corporate")!);
    expect(applied.blocks.map((block) => block.id)).toEqual(orderBefore);
    expect(applied.blocks).toHaveLength(document.blocks.length);
    expect(applied.blocks.every((block) => block.column !== "full")).toBe(true);
  });

  it("fotoğraflı şablon, görsel olmadan da yerleşimi belgeye taşır", () => {
    const document = createSampleDocument("tr");
    expect(document.header.photo).toBeNull();

    const template = findTemplate("tr", "photo-modern")!;
    const applied = applyTemplate(document, template);

    // Görsel uydurulmaz ama şablonun öngördüğü ölçüler saklanır; kullanıcı
    // fotoğrafını sonradan yüklediğinde şablonun tasarladığı boyutta görünür.
    expect(applied.header.photo?.dataUrl).toBeNull();
    expect(applied.header.photo?.size).toBe(template.header.photo?.size);
    expect(applied.header.photo?.shape).toBe(template.header.photo?.shape);
    expect(applied.header.photo?.position).toBe(template.header.photo?.position);
  });

  it("fotoğrafsız şablon, yüklenmiş portreyi silmez", () => {
    const document = createSampleDocument("tr");
    const dataUrl = "data:image/jpeg;base64,AAAA";
    document.header.photo = { dataUrl, shape: "square", size: 20, position: "right" };

    const applied = applyTemplate(document, findTemplate("tr", "ats-single")!);
    expect(applied.header.photo?.dataUrl).toBe(dataUrl);
    expect(applied.header.photo?.size).toBe(20);
  });

  it("fotoğraflı şablon, mevcut portrenin yerleşimini günceller ama görseli korur", () => {
    const document = createSampleDocument("tr");
    const dataUrl = "data:image/jpeg;base64,AAAA";
    document.header.photo = { dataUrl, shape: "square", size: 20, position: "right" };

    const applied = applyTemplate(document, findTemplate("tr", "photo-modern")!);
    expect(applied.header.photo?.dataUrl).toBe(dataUrl);
    expect(applied.header.photo?.shape).toBe("circle");
    expect(applied.header.photo?.position).toBe("right");
  });

  it("bilinmeyen kimlik için null döner", () => {
    expect(findTemplate("tr", "yok-boyle-sablon")).toBeNull();
  });
});
