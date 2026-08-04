import { defaultPage, defaultTheme } from "@/lib/defaults";
import type { BlockKind, ColumnSlot, Locale, TemplatePackage } from "@/types/resume";

/**
 * Hazır şablonlar kod değil veri olarak tutulur. Meslek veya kariyer aşaması
 * şablon adına dönüştürülmez; bölümler kullanıcı tarafından serbestçe
 * sıralanabilir. Blok iskeleti yalnızca önizleme ve ilk sütun dağılımı içindir.
 */
type OutlineEntry = {
  tr: string;
  en: string;
  kind: BlockKind;
  column?: ColumnSlot;
  style?: TemplatePackage["blockOutline"][number]["style"];
};

type PresetDefinition = {
  id: string;
  name: { tr: string; en: string };
  description: { tr: string; en: string };
  theme: Partial<TemplatePackage["theme"]>;
  page: Partial<TemplatePackage["page"]>;
  header: Partial<TemplatePackage["header"]>;
  outline: OutlineEntry[];
};

const SUMMARY: OutlineEntry = { tr: "Profesyonel Özet", en: "Professional Summary", kind: "text" };
const EXPERIENCE: OutlineEntry = { tr: "Deneyim", en: "Experience", kind: "timeline" };
const EDUCATION: OutlineEntry = { tr: "Eğitim", en: "Education", kind: "timeline" };
const PROJECTS: OutlineEntry = { tr: "Projeler", en: "Projects", kind: "timeline" };
const SKILLS: OutlineEntry = { tr: "Yetkinlikler", en: "Skills", kind: "tags" };
const LANGUAGES: OutlineEntry = { tr: "Diller", en: "Languages", kind: "pairs" };
const CERTIFICATES: OutlineEntry = { tr: "Sertifikalar", en: "Certifications", kind: "pairs" };

const side = (entry: OutlineEntry): OutlineEntry => ({ ...entry, column: "side" });
const main = (entry: OutlineEntry): OutlineEntry => ({ ...entry, column: "main" });

const SINGLE_COLUMN = [SUMMARY, EXPERIENCE, EDUCATION, PROJECTS, SKILLS, LANGUAGES];
const TWO_COLUMN = [
  main(SUMMARY),
  main(EXPERIENCE),
  main(EDUCATION),
  main(PROJECTS),
  side(SKILLS),
  side(LANGUAGES),
  side(CERTIFICATES),
];

/* Altı fotoğrafsız, dört fotoğraflı ve birbirinden ayrı on görünüm. */
const PRESETS: PresetDefinition[] = [
  {
    id: "ats-single",
    name: { tr: "ATS Sade", en: "ATS Simple" },
    description: {
      tr: "En güvenli varsayılan. Tek sütun, ince çizgili başlıklar, süs yok.",
      en: "The safest default. One column, hairline headings, no ornament.",
    },
    theme: {},
    page: {},
    header: {},
    outline: SINGLE_COLUMN,
  },
  {
    id: "modern",
    name: { tr: "Modern", en: "Modern" },
    description: {
      tr: "Temiz tipografi, kontrollü vurgu rengi ve belirgin bölüm başlıkları.",
      en: "Clean typography, controlled accent colour and distinctive section headings.",
    },
    theme: {
      tagStyle: "pill",
      organizationColored: true,
      accent: "#0f766e",
      headingColored: true,
      headingStyle: "plain",
      headingAccentBar: true,
      sectionGap: 13,
      timelineMarker: "line",
    },
    page: { margins: { top: 18, right: 18, bottom: 18, left: 18 } },
    header: { nameSizeDelta: 9 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "corporate",
    name: { tr: "Kurumsal", en: "Corporate" },
    description: {
      tr: "Sağda açık gri yan sütun; ciddi, dengeli ve kolay taranan bir düzen.",
      en: "A pale grey right sidebar; restrained, balanced and easy to scan.",
    },
    theme: {
      organizationColored: true,
      pairStyle: "meter",
      sectionGap: 10,
      itemGap: 6,
      sidebarBackground: "#f1f2f0",
      sidebarSide: "right",
      headingStyle: "rule",
    },
    page: { columns: 2, sideColumnRatio: 0.33, columnGap: 9 },
    header: {},
    outline: TWO_COLUMN,
  },
  {
    id: "serif-classic",
    name: { tr: "Klasik", en: "Classic" },
    description: {
      tr: "Ortalanmış ad ve başlıklar, serif tipografi ve geniş kenar boşlukları.",
      en: "Centred name and headings, serif typography and generous margins.",
    },
    theme: {
      fontId: "source-serif-4",
      baseFontSize: 10.5,
      lineHeight: 1.42,
      headingScale: 1.15,
      headingStyle: "rule",
      headingAlign: "center",
      accent: "#3a3a3a",
      bulletChar: "–",
      nameCase: "upper",
    },
    page: { margins: { top: 22, right: 24, bottom: 22, left: 24 } },
    header: { align: "center", nameSizeDelta: 7 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "minimal",
    name: { tr: "Minimal", en: "Minimal" },
    description: {
      tr: "Çizgisiz, renksiz ve ortalanmış; görsel hiyerarşiyi yalnızca tipografi kurar.",
      en: "Rule-free, colour-free and centred; typography alone builds the hierarchy.",
    },
    theme: {
      headingStyle: "plain",
      headingScale: 1.08,
      headingAlign: "center",
      accent: "#111111",
      mutedColor: "#6b6b6b",
      bulletChar: "·",
      sectionGap: 15,
      itemGap: 8,
      dateAlign: "inline",
    },
    page: { margins: { top: 20, right: 26, bottom: 20, left: 26 } },
    header: { align: "center", nameSizeDelta: 5 },
    outline: [SUMMARY, EXPERIENCE, EDUCATION, PROJECTS, SKILLS],
  },
  {
    id: "creative",
    name: { tr: "Yaratıcı", en: "Creative" },
    description: {
      tr: "Güçlü üst bant, büyük ad ve renkli başlıklarla daha karakterli bir görünüm.",
      en: "A strong header band, large name and coloured headings create a bolder look.",
    },
    theme: {
      tagStyle: "pill",
      organizationColored: true,
      accent: "#6d2847",
      headerBand: "#6d2847",
      headerBandTextColor: "#ffffff",
      headingColored: true,
      headingStyle: "caps",
      headingBackground: true,
      nameCase: "upper",
      sectionGap: 14,
    },
    page: { margins: { top: 18, right: 18, bottom: 18, left: 18 } },
    header: { nameSizeDelta: 11 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "photo-modern",
    name: { tr: "Modern Portre", en: "Modern Portrait" },
    description: {
      tr: "Renkli üst bantta sağ portre; temiz tipografi ve modern vurgu çizgileri.",
      en: "A right portrait in a coloured header band with clean type and modern accents.",
    },
    theme: {
      tagStyle: "pill",
      organizationColored: true,
      pairStyle: "meter",
      accent: "#0f766e",
      headerBand: "#0f766e",
      headerBandTextColor: "#ffffff",
      headingColored: true,
      headingStyle: "plain",
      headingAccentBar: true,
      sectionGap: 13,
      timelineMarker: "line",
    },
    page: { margins: { top: 18, right: 18, bottom: 16, left: 18 } },
    header: { photo: { shape: "circle", size: 26, position: "right" }, nameSizeDelta: 10 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "photo-corporate",
    name: { tr: "Kurumsal Portre", en: "Corporate Portrait" },
    description: {
      tr: "Solda açık renkli yan sütun, düzenli iletişim alanı ve ölçülü portre.",
      en: "A pale left sidebar, orderly contact area and restrained portrait treatment.",
    },
    theme: {
      organizationColored: true,
      pairStyle: "meter",
      accent: "#2f5d8a",
      headingColored: true,
      headingStyle: "underline",
      sidebarBackground: "#eef3f8",
      sidebarSide: "left",
      contactLayout: "stacked",
      sectionGap: 11,
      itemGap: 6,
    },
    page: { columns: 2, sideColumnRatio: 0.31, columnGap: 8 },
    header: { photo: { shape: "rounded", size: 26, position: "left" }, nameSizeDelta: 8 },
    outline: TWO_COLUMN,
  },
  {
    id: "photo-classic",
    name: { tr: "Klasik Portre", en: "Classic Portrait" },
    description: {
      tr: "Serif tipografi, sağ üstte yuvarlatılmış portre ve geleneksel çizgiler.",
      en: "Serif typography, a rounded portrait at top right and traditional rules.",
    },
    theme: {
      organizationColored: true,
      fontId: "source-serif-4",
      baseFontSize: 10.5,
      lineHeight: 1.4,
      headingStyle: "rule",
      headingColored: true,
      accent: "#7a2e2e",
      nameCase: "upper",
      sectionGap: 12,
    },
    page: { margins: { top: 19, right: 20, bottom: 19, left: 20 } },
    header: { photo: { shape: "rounded", size: 30, position: "right" }, nameSizeDelta: 8 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "photo-creative",
    name: { tr: "Yaratıcı Portre", en: "Creative Portrait" },
    description: {
      tr: "Koyu lacivert yan sütun, altın vurgu ve şeridin içinde dairesel portre.",
      en: "A deep navy sidebar, gold accents and a circular portrait inside the band.",
    },
    theme: {
      tagStyle: "pill",
      organizationColored: true,
      pairStyle: "meter",
      accent: "#c9a227",
      headingColored: true,
      headingStyle: "caps",
      sectionGap: 12,
      sidebarBackground: "#152238",
      sidebarTextColor: "#f2f4f8",
      sidebarSide: "left",
      contactLayout: "stacked",
      timelineMarker: "line",
    },
    page: {
      columns: 2,
      sideColumnRatio: 0.36,
      columnGap: 9,
      margins: { top: 16, right: 16, bottom: 16, left: 14 },
    },
    header: { photo: { shape: "circle", size: 30, position: "left" }, nameSizeDelta: 9 },
    outline: TWO_COLUMN,
  },
];

/** Şablonları seçili dilin başlıklarıyla üretir. */
export function builtInTemplates(locale: Locale): TemplatePackage[] {
  return PRESETS.map((preset) => ({
    id: preset.id,
    name: preset.name[locale],
    description: preset.description[locale],
    theme: { ...defaultTheme, ...preset.theme },
    page: {
      ...defaultPage,
      ...preset.page,
      margins: { ...defaultPage.margins, ...(preset.page.margins ?? {}) },
    },
    header: {
      align: "left",
      nameSizeDelta: 8,
      showHeadline: true,
      showContactIcons: true,
      separator: "·",
      fields: [],
      photo: null,
      ...preset.header,
    },
    blockOutline: preset.outline.map((entry) => ({
      title: entry[locale],
      column: entry.column ?? "full",
      style: entry.style ?? {},
      kind: entry.kind,
    })),
  }));
}

export function findTemplate(locale: Locale, id: string) {
  return builtInTemplates(locale).find((template) => template.id === id) ?? null;
}
