import { describe, expect, it } from "vitest";
import { createSampleDocument } from "@/lib/defaults";
import { applyTemplate } from "@/lib/packages";
import { templatePackageSchema } from "@/lib/resume-schema";
import { allTemplates, findTemplate, templateQuality } from "@/lib/templates/presets";

describe("hazır şablonlar", () => {
  it("her şablon güncel şemadan geçer", () => {
    for (const locale of ["tr", "en"] as const) {
      for (const template of allTemplates(locale)) {
        const parsed = templatePackageSchema.safeParse(template);
        expect(parsed.success, `${locale}/${template.id}: ${parsed.error?.message ?? ""}`).toBe(true);
      }
    }
  });

  it("kimlikler benzersiz ve iki dilde aynı", () => {
    // Bir kimliğin yalnızca tek dilde bulunması, dil değiştiren kullanıcının
    // şablonunu kaybetmesi demektir.
    const tr = allTemplates("tr");
    expect(new Set(tr.map((template) => template.id)).size).toBe(tr.length);
    expect(allTemplates("en").map((template) => template.id)).toEqual(tr.map((template) => template.id));
  });

  it("galeriyi birbirinden farklı kullanım kararlarıyla sınırlar", () => {
    const templates = allTemplates("tr");
    expect(templates).toHaveLength(5);
    expect(templates.filter((template) => template.page.columns === 1)).toHaveLength(4);
    expect(templates.filter((template) => template.page.columns === 2)).toHaveLength(1);
    expect(templates.map((template) => template.id)).toEqual([
      "ats-single",
      "modern",
      "corporate",
      "professional-grey",
      "serif-classic",
    ]);
  });

  it("kurumsal şablon renkli bilgi kolonunu solda taşır", () => {
    const corporate = findTemplate("tr", "corporate")!;
    expect(corporate.theme.sidebarSide).toBe("left");
    expect(corporate.theme.sidebarBackground).toBeTruthy();
    expect(corporate.theme.sidebarTextColor).toBeTruthy();
    expect(corporate.header.column).toBe("side-if-no-photo");
  });

  it("referans görselden uyarlanan şablon dil seviyelerini noktayla göstermez", () => {
    for (const locale of ["tr", "en"] as const) {
      const template = findTemplate(locale, "professional-grey")!;
      const languageTitle = locale === "tr" ? "Diller" : "Languages";
      const language = template.blockOutline.find((outline) => outline.title === languageTitle);
      expect(language?.style.pairStyle).toBe("plain");
      expect(template.theme.pairStyle).toBe("plain");
    }
  });

  it("sade ve klasik şablonlar editoryal hiyerarşiyi hazır getirir", () => {
    const simple = findTemplate("tr", "ats-single")!;
    const classic = findTemplate("tr", "serif-classic")!;

    for (const template of [simple, classic]) {
      expect(template.theme.typographyProfile).toBe("editorial");
      expect(template.theme.entryOrder).toBe("organizationFirst");
      expect(template.theme.headingColored).toBe(true);
      expect(template.header.showContactIcons).toBe(false);
      expect(template.header.nameSizeDelta).toBeGreaterThanOrEqual(14);
    }
    expect(classic.theme.fontId).toBe("source-serif-4");
    expect(classic.header.align).toBe("center");
    expect(classic.theme.headingAlign).toBe("left");
  });

  it("her şablon iki dilde ATS ve kullanım amacı açıklaması taşır", () => {
    for (const locale of ["tr", "en"] as const) {
      for (const template of allTemplates(locale)) {
        const quality = templateQuality(locale, template.id);
        expect(quality?.purpose.length).toBeGreaterThan(20);
        expect(quality?.note.length).toBeGreaterThan(20);
      }
    }
    expect(templateQuality("tr", "ats-single")?.ats).toBe("maximum");
    expect(templateQuality("en", "corporate")?.ats).toBe("balanced");
  });

  it("yetkinlikleri kademeli seviye göstergesi olmadan metinsel etiketler olarak sunar", () => {
    for (const locale of ["tr", "en"] as const) {
      const title = locale === "tr" ? "Yetkinlikler" : "Skills";
      for (const template of allTemplates(locale)) {
        const skills = template.blockOutline.filter((outline) => outline.title === title);
        expect(skills.length, `${locale}/${template.id}: yetkinlik bölümü yok`).toBeGreaterThan(0);
        expect(skills.every((outline) => outline.kind === "tags")).toBe(true);
        expect(skills.every((outline) => !["meter", "dots"].includes(outline.style.pairStyle ?? ""))).toBe(true);
      }
    }
  });

  it("koyu yan şeritte metin rengi tanımlanır", () => {
    for (const template of allTemplates("tr")) {
      // Okunurluk: koyu bir şeride koyu metin bırakılamaz.
      if (template.theme.sidebarTextColor) expect(template.theme.sidebarBackground).toBeTruthy();
    }
  });

  it("bant kullanan şablon bant metni rengini de tanımlar", () => {
    for (const template of allTemplates("tr")) {
      if (template.theme.headerBand) expect(template.theme.headerBandTextColor).toBeTruthy();
    }
  });

  it("yan şerit yalnızca iki sütunlu şablonlarda tanımlanır", () => {
    for (const template of allTemplates("tr")) {
      if (template.theme.sidebarBackground) expect(template.page.columns).toBe(2);
    }
  });

  it("başlığı ve portreyi sütuna alan şablonlar iki sütunludur", () => {
    for (const template of allTemplates("tr")) {
      // Tek sütunlu düzende ne geniş sütun ne de yan şerit vardır; bu tercihler
      // sessizce yok sayılır ve şablon tasarlandığından başka görünürdü.
      if (template.header.column === "main") expect(template.page.columns).toBe(2);
      if (template.header.photo?.position === "side") expect(template.page.columns).toBe(2);
    }
  });

  it("başlığı sütuna alan şablon yan şerit de tanımlar", () => {
    for (const template of allTemplates("tr")) {
      // Başlığı geniş sütuna almanın tek sebebi şeridi kâğıdın tepesine kadar
      // uzatmaktır; şerit yoksa düzen yalnızca daralmış olur.
      if (template.header.column === "main") expect(template.theme.sidebarBackground).toBeTruthy();
    }
  });

  it("iki sütunlu şablonlar bloklarını gerçekten sütunlara dağıtır", () => {
    for (const template of allTemplates("tr")) {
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

  it("portre yerleşimi eklenen bir şablon, görsel olmadan da yerleşimi belgeye taşır", () => {
    const document = createSampleDocument("tr");
    expect(document.header.photo).toBeNull();

    const template = structuredClone(findTemplate("tr", "modern")!);
    template.header.photo = { shape: "circle", size: 26, position: "right" };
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

  it("portre yerleşimi eklenen şablon, mevcut görseli korur", () => {
    const document = createSampleDocument("tr");
    const dataUrl = "data:image/jpeg;base64,AAAA";
    document.header.photo = { dataUrl, shape: "square", size: 20, position: "right" };

    const template = structuredClone(findTemplate("tr", "modern")!);
    template.header.photo = { shape: "circle", size: 26, position: "right" };
    const applied = applyTemplate(document, template);
    expect(applied.header.photo?.dataUrl).toBe(dataUrl);
    expect(applied.header.photo?.shape).toBe("circle");
    expect(applied.header.photo?.position).toBe("right");
  });

  it("bilinmeyen kimlik için null döner", () => {
    expect(findTemplate("tr", "yok-boyle-sablon")).toBeNull();
  });
});
