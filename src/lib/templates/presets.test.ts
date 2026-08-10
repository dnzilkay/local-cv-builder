import { describe, expect, it } from "vitest";
import { templatePackageSchema } from "@/lib/resume-schema";
import {
  allTemplates,
  builtInTemplates,
  experimentalTemplates,
  findTemplate,
} from "@/lib/templates/presets";

describe("hazır şablon kataloğu", () => {
  it("yalnızca adım adım onaylanan şablonları gösterir", () => {
    for (const locale of ["tr", "en"] as const) {
      const templates = builtInTemplates(locale);
      expect(templates.map((template) => template.id)).toEqual([
        "soft-gray-portrait",
        "classic-rule",
        "centered-classic",
        "centered-lists",
        "blue-corporate",
        "orange-split",
        "green-sidebar",
        "navy-banner",
        "navy-icons",
        "plum-portrait",
        "textured-header",
        "finance-split",
        "technical-portrait",
        "executive-serif",
      ]);
      expect(allTemplates(locale)).toHaveLength(14);
      expect(experimentalTemplates(locale)).toEqual([]);
    }
  });

  it("Yönetici Serif yoğun kariyer akışını gri bantlar ve serif tipografiyle kurar", () => {
    const template = findTemplate("tr", "executive-serif");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.header).toMatchObject({ photo: null, headlineLayout: "inline" });
    expect(template?.theme).toMatchObject({
      fontId: "source-serif-4",
      headingStyle: "caps",
      headingAlign: "center",
      headingBackground: true,
      contactLayout: "inline",
      dateAlign: "right",
      organizationItalic: true,
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Yetkinlikler")?.style).toMatchObject({
      tagStyle: "grid",
      columns: 2,
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Diller")?.style).toMatchObject({
      pairStyle: "text",
      columns: 3,
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Eğitim")?.style.entryOrder).toBe(
      "organizationTitleInline",
    );
  });

  it("Teknik Portre yuvarlatılmış fotoğrafı ve seviyeli alanları iki sütunda gösterir", () => {
    const template = findTemplate("tr", "technical-portrait");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.header).toMatchObject({
      photo: { shape: "portrait-rounded", position: "left" },
      headlineLayout: "below",
    });
    expect(template?.theme).toMatchObject({
      headingStyle: "underline",
      contactLayout: "grid",
      dateAlign: "right",
      timelineLocationAlign: "right",
      pairStyle: "dots",
      entryOrder: "organizationTitleInline",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Yetkinlikler")?.style).toMatchObject({
      pairStyle: "dots",
      columns: 2,
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Diller")?.style.columns).toBe(2);
    expect(template?.blockOutline.find((outline) => outline.title === "Sertifikalar")?.style).toMatchObject({
      tagStyle: "grid",
      columns: 2,
    });
  });

  it("Finans İkili kişisel ve kariyer bölümlerini iki farklı sütunda düzenler", () => {
    const template = findTemplate("tr", "finance-split");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.page).toMatchObject({ columns: 2, sideColumnRatio: 0.42 });
    expect(template?.header).toMatchObject({
      column: "side",
      photo: { shape: "circle", position: "side" },
    });
    expect(template?.theme).toMatchObject({
      headingAlign: "center",
      headingBackground: true,
      contactLayout: "stacked",
      dateAlign: "below",
      pairStyle: "meter",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Özet")?.column).toBe("side");
    expect(template?.blockOutline.find((outline) => outline.title === "Diller")?.style).toMatchObject({
      headingIcon: "languages",
      pairStyle: "meter",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Profesyonel Deneyim")?.column).toBe("main");
    expect(template?.blockOutline.find((outline) => outline.title === "Sertifikalar")?.style).toMatchObject({
      headingIcon: "certificate",
      tagStyle: "list",
    });
  });

  it("Dokulu Başlık çapraz bandı, rozetleri ve iki sütunlu yetkinlikleri taşır", () => {
    const template = findTemplate("tr", "textured-header");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.header).toMatchObject({ photo: null, headlineLayout: "below" });
    expect(template?.theme).toMatchObject({
      headerBand: "#173f40",
      headerBandTextColor: "#ffffff",
      headerPattern: "diagonal",
      headingStyle: "short-rule",
      tagStyle: "pill",
      pairStyle: "pill",
      dateAlign: "right",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Sertifikalar")?.style).toMatchObject({
      tagStyle: "pill",
      columns: 2,
    });
    expect(
      template?.blockOutline.find((outline) => outline.title === "Yetkinlikler" && outline.kind === "achievements")?.style,
    ).toMatchObject({ columns: 2 });
  });

  it("Mürdüm Portre dikey fotoğrafı ve kişisel bölümleri sol şeritte toplar", () => {
    const template = findTemplate("tr", "plum-portrait");
    const parsed = templatePackageSchema.safeParse(template);
    expect(parsed.success, parsed.success ? "" : JSON.stringify(parsed.error.issues)).toBe(true);
    expect(template?.page).toMatchObject({ columns: 2, sideColumnRatio: 0.39 });
    expect(template?.header).toMatchObject({
      column: "side",
      headlineLayout: "below",
      photo: { shape: "portrait", position: "side" },
    });
    expect(template?.theme).toMatchObject({
      sidebarBackground: "#6e3157",
      sidebarSide: "left",
      sidebarTextColor: "#ffffff",
      headingStyle: "caps-short-rule",
      contactLayout: "stacked",
      dateAlign: "below",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Özet")?.column).toBe("side");
    expect(template?.blockOutline.find((outline) => outline.title === "Diller")?.style).toMatchObject({
      pairStyle: "dots",
      columns: 1,
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Profesyonel Deneyim")?.column).toBe("main");
  });

  it("İkonlu Lacivert bölüm şeritlerini ve bölüm bazlı sütun sayılarını korur", () => {
    const template = findTemplate("tr", "navy-icons");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.header).toMatchObject({
      headlineLayout: "below",
      photo: { shape: "circle", position: "right" },
    });
    expect(template?.theme).toMatchObject({
      headerBand: "#1a3948",
      headingAlign: "center",
      headingBackground: true,
      contactLayout: "grid",
      dateAlign: "left",
      timelineLocationAlign: "left",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Profesyonel Deneyim")?.style).toMatchObject({
      headingIcon: "experience",
      entryOrder: "organizationFirst",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Eğitim")?.style).toMatchObject({
      headingIcon: "education",
      entryOrder: "titleFirst",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Yetkinlikler")?.style.columns).toBe(3);
    expect(template?.blockOutline.find((outline) => outline.title === "Diller")?.style).toMatchObject({
      pairStyle: "dots",
      columns: 2,
    });
  });

  it("Lacivert Bant koyu portre başlığını kısa çizgiler ve üç sütunlu listelerle kurar", () => {
    const template = findTemplate("tr", "navy-banner");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.header).toMatchObject({
      headlineLayout: "inline",
      photo: { shape: "circle", position: "right" },
    });
    expect(template?.theme).toMatchObject({
      headerBand: "#084b70",
      headerBandTextColor: "#ffffff",
      headingStyle: "short-rule",
      contactLayout: "grid",
      dateAlign: "right",
      timelineLocationAlign: "right",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Yetkinlikler")?.style).toMatchObject({
      tagStyle: "grid",
      columns: 3,
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Diller")?.style).toMatchObject({
      pairStyle: "list",
      columns: 3,
    });
  });

  it("Yeşil Yan Sütun başlığı ve kişisel bölümleri koyu sol şeride alır", () => {
    const template = findTemplate("tr", "green-sidebar");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.page).toMatchObject({ columns: 2, sideColumnRatio: 0.42 });
    expect(template?.header).toMatchObject({ column: "side", photo: null });
    expect(template?.theme).toMatchObject({
      sidebarBackground: "#365246",
      sidebarSide: "left",
      sidebarTextColor: "#f4f2eb",
      contactLayout: "stacked",
      dateAlign: "below",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Özet")?.column).toBe("side");
    expect(template?.blockOutline.find((outline) => outline.title === "Profesyonel Deneyim")?.column).toBe("main");
  });

  it("Turuncu İkili bölümleri ikonlu iki sütuna ve farklı kayıt sıralarına dağıtır", () => {
    const template = findTemplate("tr", "orange-split");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.page).toMatchObject({ columns: 2, sideColumnRatio: 0.3 });
    expect(template?.header).toMatchObject({
      headlineLayout: "inline",
      photo: { shape: "circle", position: "left" },
    });
    expect(template?.theme).toMatchObject({
      accent: "#f59e0b",
      dateAlign: "below",
      contactLayout: "grid3",
      contactIconsColored: true,
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Profesyonel Deneyim")?.style).toMatchObject({
      headingIcon: "experience",
      entryOrder: "titleOrganizationInline",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Eğitim")?.style).toMatchObject({
      headingIcon: "education",
      entryOrder: "organizationTitleInline",
    });
  });

  it("Mavi Kurumsal kurumları unvanla aynı satıra, dilleri üç sütuna yerleştirir", () => {
    const template = findTemplate("tr", "blue-corporate");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.theme).toMatchObject({
      fontId: "carlito",
      headerColored: true,
      headingColored: true,
      entryOrder: "titleOrganizationInline",
      timelineLocationAlign: "right",
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Diller")?.style).toMatchObject({
      pairStyle: "stacked",
      columns: 3,
    });
    expect(
      template?.blockOutline.find((outline) => outline.title === "Sertifikalar" && outline.kind === "pairs")?.style,
    ).toMatchObject({ pairStyle: "list", columns: 2 });
  });

  it("Merkez Liste seviyesiz bölümleri iki sütunlu madde listeleri olarak taşır", () => {
    const template = findTemplate("tr", "centered-lists");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.theme).toMatchObject({
      headingStyle: "caps-rule",
      dateAlign: "right",
      timelineLocationAlign: "right",
      tagStyle: "grid",
      pairStyle: "list",
    });
    for (const title of ["Yetkinlikler", "Sertifikalar", "Diller"]) {
      const outlines = template?.blockOutline.filter((outline) => outline.title === title) ?? [];
      expect(outlines.length).toBeGreaterThan(0);
      expect(outlines.every((outline) => outline.style.columns === 2)).toBe(true);
    }
  });

  it("Merkez Klasik bloklara referanstaki farklı yetkinlik ve sertifika düzenlerini uygular", () => {
    const template = findTemplate("tr", "centered-classic");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.header).toMatchObject({ align: "center", photo: null, headlineLayout: "below" });
    expect(template?.theme).toMatchObject({
      headingStyle: "caps-rule",
      dateAlign: "right",
      timelineLocationAlign: "right",
      organizationItalic: true,
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Yetkinlikler")?.style).toMatchObject({
      tagStyle: "list",
      columns: 1,
    });
    expect(template?.blockOutline.find((outline) => outline.title === "Sertifikalar")?.style).toMatchObject({
      tagStyle: "grid",
      columns: 3,
    });
  });

  it("Gri Portre güncel şemadan geçer ve referans düzenini taşır", () => {
    const template = findTemplate("tr", "soft-gray-portrait");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.header.photo).toEqual({ shape: "circle", size: 32, position: "left" });
    expect(template?.theme).toMatchObject({
      fontId: "source-serif-4",
      dateAlign: "left",
      contactLayout: "grid",
      headingBackground: true,
      tagStyle: "grid",
      pairStyle: "dots",
    });
  });

  it("Klasik Çizgi referansındaki fotoğrafsız ve çift sütunlu yetkinlik düzenini taşır", () => {
    const template = findTemplate("tr", "classic-rule");
    expect(templatePackageSchema.safeParse(template).success).toBe(true);
    expect(template?.header).toMatchObject({ photo: null, headlineLayout: "inline" });
    expect(template?.theme).toMatchObject({
      fontId: "source-serif-4",
      dateAlign: "left",
      contactLayout: "grid",
      headingStyle: "underline",
      tagStyle: "grid",
      pairStyle: "dots",
    });
    expect(
      template?.blockOutline.find((outline) => outline.kind === "pairs" && outline.title === "Yetkinlikler")?.style.columns,
    ).toBe(2);
  });

  it("kaldırılmış eski şablon kimliklerini geri getirmez", () => {
    expect(findTemplate("tr", "ats-single")).toBeNull();
    expect(findTemplate("en", "photo-modern")).toBeNull();
  });
});
