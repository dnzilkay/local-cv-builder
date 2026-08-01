import { defaultPage, defaultTheme } from "@/lib/defaults";
import type { BlockKind, ColumnSlot, Locale, TemplatePackage } from "@/types/resume";

/**
 * Hazır şablonlar kod değil veri olarak tutulur: hepsi tek dosyada aynı
 * `TemplatePackage` şeklini paylaşır, dolayısıyla şema değiştiğinde tek yerde
 * bakım yapılır ve her şablon otomatik olarak aynı doğrulamadan geçer.
 *
 * Blok başlıkları belgeye uygulanırken `applyTemplate` mevcut içeriği eşleştirir;
 * bu yüzden başlıklar TR/EN olarak iki dilde tanımlanır.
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

/*
 * Her şablon ayrı bir yaklaşımı temsil eder; aralarındaki fark yalnızca punto ve
 * renk değil, sayfanın kurgusu: yan şeridin olup olmadığı ve hangi tarafta durduğu,
 * başlıkların hizası ve dolgusu, adın yazımı, iletişimin tek satır mı yığın mı olduğu.
 * Aynı imzayı taşıyan iki şablon bulunmaması testle korunur.
 */
const PRESETS: PresetDefinition[] = [
  {
    id: "ats-single",
    name: { tr: "ATS Tek Sütun", en: "ATS Single Column" },
    description: {
      tr: "En güvenli varsayılan. Tek sütun, ince çizgili başlıklar, süs yok.",
      en: "The safest default. One column, hairline headings, no ornament.",
    },
    theme: {},
    page: {},
    header: {},
    outline: [SUMMARY, EXPERIENCE, EDUCATION, SKILLS, PROJECTS, LANGUAGES],
  },
  {
    id: "compact",
    name: { tr: "Kompakt", en: "Compact" },
    description: {
      tr: "Uzun geçmişi tek sayfaya sıkıştırır: küçük punto, dar boşluk, BÜYÜK HARF başlıklar.",
      en: "Squeezes a long history onto one page: small type, tight spacing, CAPS headings.",
    },
    theme: {
      baseFontSize: 9.25,
      lineHeight: 1.22,
      headingScale: 1.1,
      sectionGap: 7,
      itemGap: 4,
      headingStyle: "caps",
      dateAlign: "inline",
    },
    page: { margins: { top: 12, right: 13, bottom: 12, left: 13 } },
    header: { nameSizeDelta: 5 },
    outline: [SUMMARY, EXPERIENCE, PROJECTS, SKILLS, EDUCATION],
  },
  {
    id: "two-column",
    name: { tr: "İki Sütun", en: "Two Column" },
    description: {
      tr: "Sağda gri şerit: yetkinlikler ve diller ayrı bir alanda toplanır.",
      en: "A grey band on the right gathers skills and languages in their own space.",
    },
    theme: {
      sectionGap: 10,
      itemGap: 6,
      sidebarBackground: "#f1f2f0",
      sidebarSide: "right",
      contactLayout: "inline",
    },
    page: { columns: 2, sideColumnRatio: 0.33, columnGap: 9 },
    header: {},
    outline: [
      main(SUMMARY),
      main(EXPERIENCE),
      main(EDUCATION),
      side(SKILLS),
      side(LANGUAGES),
      side(CERTIFICATES),
    ],
  },
  {
    id: "serif-classic",
    name: { tr: "Serif Klasik", en: "Serif Classic" },
    description: {
      tr: "Ortalanmış ad ve bölüm başlıkları, serif tipografi, geniş kenarlar.",
      en: "Centred name and section headings, serif type, generous margins.",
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
    outline: [SUMMARY, EDUCATION, EXPERIENCE, { tr: "Yayınlar", en: "Publications", kind: "pairs" }, SKILLS, LANGUAGES],
  },
  {
    id: "photo-modern",
    name: { tr: "Fotoğraflı Modern", en: "Modern with Photo" },
    description: {
      tr: "Solda koyu yeşil şerit ve portre; iletişim alt alta dizilir.",
      en: "A deep green band and portrait on the left; contact details stack.",
    },
    theme: {
      accent: "#2b5f57",
      headingColored: true,
      headingStyle: "plain",
      sectionGap: 11,
      sidebarBackground: "#e7efec",
      sidebarSide: "left",
      contactLayout: "stacked",
    },
    page: { columns: 2, sideColumnRatio: 0.34, columnGap: 9 },
    header: { photo: { shape: "circle", size: 28, position: "left" }, nameSizeDelta: 9 },
    outline: [main(SUMMARY), main(EXPERIENCE), main(EDUCATION), side(SKILLS), side(LANGUAGES), side(CERTIFICATES)],
  },
  {
    id: "executive",
    name: { tr: "Yönetici", en: "Executive" },
    description: {
      tr: "Büyük harf ad, koyu dolgulu başlık şeritleri, bol boşluk.",
      en: "An uppercase name, solid heading bars and plenty of breathing room.",
    },
    theme: {
      baseFontSize: 10.5,
      lineHeight: 1.45,
      headingScale: 1.05,
      sectionGap: 16,
      itemGap: 9,
      headingStyle: "caps",
      headingBackground: true,
      accent: "#1b2a3a",
      nameCase: "upper",
    },
    page: { margins: { top: 20, right: 20, bottom: 20, left: 20 }, maxPages: 2 },
    header: { nameSizeDelta: 11 },
    outline: [
      SUMMARY,
      { tr: "Öne Çıkan Başarılar", en: "Key Achievements", kind: "bullets" },
      EXPERIENCE,
      { tr: "Kurul ve Danışmanlık", en: "Board & Advisory", kind: "pairs" },
      EDUCATION,
      SKILLS,
    ],
  },
  {
    id: "graduate",
    name: { tr: "Yeni Mezun", en: "Graduate" },
    description: {
      tr: "Eğitim ve projeler önde; solda açık mavi şerit, iletişim yığın hâlinde.",
      en: "Education and projects first, a pale blue band on the left, stacked contact.",
    },
    theme: {
      sectionGap: 11,
      itemGap: 6,
      accent: "#2f5d8a",
      headingColored: true,
      sidebarBackground: "#eef3f8",
      sidebarSide: "left",
      contactLayout: "stacked",
    },
    page: { columns: 2, sideColumnRatio: 0.3, columnGap: 8, maxPages: 1 },
    header: {},
    outline: [
      main(SUMMARY),
      main(EDUCATION),
      main(PROJECTS),
      main({ tr: "Staj ve Deneyim", en: "Internships & Experience", kind: "timeline" }),
      side(SKILLS),
      side(LANGUAGES),
      side({ tr: "İlgi Alanları", en: "Interests", kind: "bullets" }),
    ],
  },
  {
    id: "technical",
    name: { tr: "Teknik", en: "Technical" },
    description: {
      tr: "Yetkinlikler en üstte, tarihler başlık yanında; anahtar kelime taraması için sıkı düzen.",
      en: "Skills first, dates inline with titles — a dense layout built for keyword scans.",
    },
    theme: {
      fontId: "carlito",
      baseFontSize: 9.75,
      lineHeight: 1.28,
      sectionGap: 9,
      itemGap: 5,
      headingStyle: "underline",
      dateAlign: "inline",
      accent: "#334155",
    },
    page: { margins: { top: 14, right: 15, bottom: 14, left: 15 } },
    header: {},
    outline: [SUMMARY, SKILLS, EXPERIENCE, PROJECTS, CERTIFICATES, EDUCATION],
  },
  {
    id: "minimal",
    name: { tr: "Minimal", en: "Minimal" },
    description: {
      tr: "Çizgisiz, renksiz, ortalanmış başlıklar; her şeyi tipografi taşır.",
      en: "No rules, no colour, centred headings — typography carries everything.",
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
    outline: [SUMMARY, EXPERIENCE, EDUCATION, SKILLS, PROJECTS],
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
