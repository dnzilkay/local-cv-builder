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
const ACHIEVEMENTS: OutlineEntry = { tr: "Öne Çıkanlar", en: "Key Achievements", kind: "achievements" };
const EXPERIENCE: OutlineEntry = { tr: "Deneyim", en: "Experience", kind: "timeline" };
const EDUCATION: OutlineEntry = { tr: "Eğitim", en: "Education", kind: "timeline" };
const PROJECTS: OutlineEntry = { tr: "Projeler", en: "Projects", kind: "timeline" };
const SKILLS: OutlineEntry = { tr: "Yetkinlikler", en: "Skills", kind: "tags" };
const LANGUAGES: OutlineEntry = { tr: "Diller", en: "Languages", kind: "pairs" };
const CERTIFICATES: OutlineEntry = { tr: "Sertifikalar", en: "Certifications", kind: "pairs" };

const side = (entry: OutlineEntry): OutlineEntry => ({ ...entry, column: "side" });
const main = (entry: OutlineEntry): OutlineEntry => ({ ...entry, column: "main" });

const SINGLE_COLUMN = [SUMMARY, ACHIEVEMENTS, EXPERIENCE, EDUCATION, PROJECTS, SKILLS, LANGUAGES];
const TWO_COLUMN = [
  main(SUMMARY),
  main(EXPERIENCE),
  main(EDUCATION),
  main(PROJECTS),
  side(ACHIEVEMENTS),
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

  /*
   * Aşağıdakiler, yaygın ticari CV araçlarının en çok kullanılan düzenlerinden
   * yola çıkarak eklendi. Kopya değiller: aynı yapısal fikirler (ortalanmış
   * çizgili başlıklar, üstte renkli bant + iki sütun, kurum adının unvanın
   * üstünde durması, çerçeveli yetkinlik kutuları) kendi tema eksenlerimizle
   * kurulmuş hâlleri.
   */
  {
    id: "editorial",
    name: { tr: "Editoryal", en: "Editorial" },
    description: {
      tr: "Ortalanmış çizgili başlıklar, serif ad ve kurum adı unvanın üstünde.",
      en: "Centred ruled headings, a serif name and the employer above each title.",
    },
    theme: {
      fontId: "source-serif-4",
      baseFontSize: 9.75,
      lineHeight: 1.38,
      headingScale: 1.22,
      headingStyle: "rule",
      headingAlign: "center",
      accent: "#1f2937",
      mutedColor: "#6b7280",
      entryOrder: "organizationFirst",
      sectionGap: 13,
      itemGap: 6,
    },
    page: { margins: { top: 18, right: 20, bottom: 18, left: 20 } },
    header: { align: "center", nameSizeDelta: 8 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "banner-split",
    name: { tr: "Bantlı İkili", en: "Banner Split" },
    description: {
      tr: "Üstte lacivert bant, altında iki sütun ve çerçeveli yetkinlik kutuları.",
      en: "A navy banner across the top, two columns beneath and outlined skill boxes.",
    },
    theme: {
      accent: "#1e3a5f",
      headerBand: "#1e3a5f",
      headerBandTextColor: "#ffffff",
      headingColored: true,
      headingStyle: "underline",
      nameCase: "upper",
      tagStyle: "outline",
      pairStyle: "meter",
      organizationColored: true,
      sectionGap: 11,
      itemGap: 5,
    },
    page: { columns: 2, sideColumnRatio: 0.36, columnGap: 10, margins: { top: 16, right: 16, bottom: 16, left: 16 } },
    header: { nameSizeDelta: 10 },
    outline: TWO_COLUMN,
  },
  {
    id: "compact-dense",
    name: { tr: "Yoğun", en: "Compact" },
    description: {
      tr: "Küçük punto ve dar boşluklarla uzun geçmişi tek sayfada toplar.",
      en: "Small type and tight spacing fit a long history onto a single page.",
    },
    theme: {
      baseFontSize: 9.25,
      lineHeight: 1.24,
      headingScale: 1.05,
      headingStyle: "caps",
      headingColored: true,
      accent: "#4c3fa8",
      sectionGap: 8,
      itemGap: 4,
      entryOrder: "organizationFirst",
      organizationColored: true,
      bulletChar: "•",
    },
    page: { margins: { top: 13, right: 14, bottom: 13, left: 14 } },
    header: { nameSizeDelta: 6 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "rail",
    name: { tr: "Ray", en: "Rail" },
    description: {
      tr: "Solda ince zaman rayı, yeşil vurgu ve satır içi tarihler.",
      en: "A slim timeline rail on the left, green accents and inline dates.",
    },
    theme: {
      accent: "#15803d",
      headingStyle: "caps",
      headingColored: true,
      timelineMarker: "line",
      dateAlign: "inline",
      entryOrder: "organizationFirst",
      organizationColored: true,
      sectionGap: 12,
      itemGap: 6,
    },
    page: { margins: { top: 17, right: 18, bottom: 17, left: 18 } },
    header: { nameSizeDelta: 8 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "photo-banner",
    name: { tr: "Bantlı Portre", en: "Banner Portrait" },
    description: {
      tr: "Portre üst bandın içinde sağda; altında iki sütun ve seviye çubukları.",
      en: "The portrait sits right inside the top banner, with two columns below.",
    },
    theme: {
      accent: "#1b3b6f",
      headerBand: "#1b3b6f",
      headerBandTextColor: "#ffffff",
      headingColored: true,
      headingStyle: "underline",
      nameCase: "upper",
      tagStyle: "outline",
      pairStyle: "meter",
      organizationColored: true,
      sectionGap: 11,
      itemGap: 5,
    },
    page: { columns: 2, sideColumnRatio: 0.38, columnGap: 10, margins: { top: 16, right: 16, bottom: 16, left: 16 } },
    header: { photo: { shape: "circle", size: 24, position: "right" }, nameSizeDelta: 10 },
    outline: TWO_COLUMN,
  },
  {
    id: "photo-rail",
    name: { tr: "Ray Portre", en: "Rail Portrait" },
    description: {
      tr: "Ortalanmış dairesel portre, ince çizgili başlıklar ve renkli kurum adları.",
      en: "A centred circular portrait, hairline headings and coloured employers.",
    },
    theme: {
      accent: "#2563eb",
      headingStyle: "rule",
      headingAlign: "center",
      headingColored: false,
      entryOrder: "organizationFirst",
      organizationColored: true,
      dateAlign: "right",
      sectionGap: 13,
      itemGap: 6,
    },
    page: { margins: { top: 18, right: 20, bottom: 18, left: 20 } },
    header: { align: "center", photo: { shape: "circle", size: 26, position: "left" }, nameSizeDelta: 8 },
    outline: SINGLE_COLUMN,
  },
];

export const EXPERIMENTAL_PRESETS: PresetDefinition[] = [
  {
    id: "exp-classic-centered",
    name: { tr: "Ortalanmış Klasik", en: "Classic Centered" },
    description: {
      tr: "Tek sütunlu, ortalanmış geleneksel ve akademik düzen. Fotoğrafsız kullanım için ideal.",
      en: "Traditional single-column layout with centered header and serif typography. Ideal without photo.",
    },
    theme: {
      fontId: "source-serif-4",
      baseFontSize: 10.5,
      lineHeight: 1.42,
      headingStyle: "rule",
      headingAlign: "center",
      accent: "#2b2b2b",
      bulletChar: "–",
      nameCase: "upper",
      headingColored: false,
    },
    page: { margins: { top: 22, right: 24, bottom: 22, left: 24 } },
    header: { align: "center", nameSizeDelta: 7 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "exp-dark-sidebar",
    name: { tr: "Koyu Sol Sütun", en: "Dark Left Sidebar" },
    description: {
      tr: "Sol tarafta koyu lacivert sabit kolon; yüksek kontrast ve yetenek odaklı düzen.",
      en: "Deep dark left sidebar layout with high contrast skill representation.",
    },
    theme: {
      accent: "#14b8a6",
      headingColored: true,
      headingStyle: "caps",
      headingAccentBar: true,
      sidebarBackground: "#1e293b",
      sidebarTextColor: "#f8fafc",
      sidebarSide: "left",
      contactLayout: "stacked",
      tagStyle: "pill",
      pairStyle: "meter",
      sectionGap: 12,
    },
    page: { columns: 2, sideColumnRatio: 0.35, columnGap: 9 },
    header: { photo: { shape: "rounded", size: 30, position: "side" }, nameSizeDelta: 9, column: "main" },
    outline: TWO_COLUMN,
  },
  {
    id: "exp-executive-header",
    name: { tr: "Yönetici Bandı", en: "Executive Header" },
    description: {
      tr: "Üstte tam genişlikte koyu başlık alanı, sağda portre ve iki sütunlu alt yapı.",
      en: "Full-width dark header band with right portrait for executive profiles.",
    },
    theme: {
      accent: "#0ea5e9",
      headerBand: "#0f172a",
      headerBandTextColor: "#ffffff",
      headingColored: true,
      headingStyle: "caps",
      headingAccentBar: true,
      nameCase: "upper",
      tagStyle: "outline",
      pairStyle: "meter",
      organizationColored: true,
      sectionGap: 12,
    },
    page: { columns: 2, sideColumnRatio: 0.36, columnGap: 10 },
    header: { photo: { shape: "circle", size: 30, position: "right" }, nameSizeDelta: 10 },
    outline: TWO_COLUMN,
  },
  {
    id: "exp-centered-profile",
    name: { tr: "Ortalanmış Portre", en: "Centered Profile" },
    description: {
      tr: "Üst ortada dairesel fotoğraf, dengeli ortalanmış başlık ve tek sütunlu akış.",
      en: "Centered circular portrait header with balanced single column layout.",
    },
    theme: {
      accent: "#2563eb",
      headingStyle: "rule",
      headingAlign: "center",
      headingColored: true,
      entryOrder: "organizationFirst",
      organizationColored: true,
      sectionGap: 14,
      itemGap: 7,
    },
    page: { margins: { top: 18, right: 20, bottom: 18, left: 20 } },
    header: { align: "center", photo: { shape: "circle", size: 32, position: "left" }, nameSizeDelta: 9 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "exp-compact-corporate",
    name: { tr: "Sıkı Kurumsal", en: "Compact Corporate" },
    description: {
      tr: "Dar satır aralığı, kalın bölüm çizgileri ve kurumsal adaylara göre yoğun bir yapı.",
      en: "Tight spacing and bold line dividers optimized for corporate candidates.",
    },
    theme: {
      baseFontSize: 9.5,
      lineHeight: 1.28,
      headingScale: 1.08,
      headingStyle: "caps",
      headingColored: true,
      headingBackground: true,
      accent: "#1f2937",
      sectionGap: 9,
      itemGap: 5,
      entryOrder: "organizationFirst",
      organizationColored: true,
    },
    page: { margins: { top: 14, right: 16, bottom: 14, left: 16 } },
    header: { photo: { shape: "circle", size: 26, position: "right" }, nameSizeDelta: 7 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "exp-professional-two-column",
    name: { tr: "Profesyonel İki Sütun", en: "Professional Two Column" },
    description: {
      tr: "Geniş sol deneyim sütunu, sağda dikey yetenek ve sertifika paneli.",
      en: "Wide left experience column with structured right skill rail.",
    },
    theme: {
      organizationColored: true,
      pairStyle: "meter",
      accent: "#1d4ed8",
      headingColored: true,
      headingStyle: "rule",
      headingAccentBar: true,
      sidebarBackground: "#f1f5f9",
      sidebarSide: "right",
      contactLayout: "inline",
      sectionGap: 11,
    },
    page: { columns: 2, sideColumnRatio: 0.34, columnGap: 9 },
    header: { nameSizeDelta: 8, column: "main" },
    outline: TWO_COLUMN,
  },
  {
    id: "exp-right-accent-sidebar",
    name: { tr: "Sağ Renkli Panel", en: "Right Accent Sidebar" },
    description: {
      tr: "Sağ tarafta renkli dikey panel; modern teknoloji ve SaaS görünümü.",
      en: "Deep teal vertical panel on the right for modern SaaS/tech profiles.",
    },
    theme: {
      tagStyle: "pill",
      organizationColored: true,
      pairStyle: "meter",
      accent: "#0a9396",
      headingColored: true,
      headingStyle: "caps",
      headingAccentBar: true,
      sectionGap: 12,
      sidebarBackground: "#005f73",
      sidebarTextColor: "#f4fbfb",
      sidebarSide: "right",
      contactLayout: "stacked",
    },
    page: { columns: 2, sideColumnRatio: 0.35, columnGap: 9 },
    header: { photo: { shape: "circle", size: 28, position: "side" }, nameSizeDelta: 9, column: "main" },
    outline: TWO_COLUMN,
  },
  {
    id: "exp-timeline-resume",
    name: { tr: "Zaman Çizelgesi", en: "Timeline Resume" },
    description: {
      tr: "Deneyimler için solda dikey çizgi ve nokta zaman göstergesi.",
      en: "Vertical timeline marker layout highlighting dates and milestones.",
    },
    theme: {
      accent: "#059669",
      headingStyle: "caps",
      headingColored: true,
      headingAccentBar: true,
      timelineMarker: "line",
      dateAlign: "inline",
      nameCase: "upper",
      entryOrder: "organizationFirst",
      organizationColored: true,
      sectionGap: 13,
    },
    page: { margins: { top: 18, right: 18, bottom: 18, left: 18 } },
    header: { photo: { shape: "circle", size: 28, position: "left" }, nameSizeDelta: 9 },
    outline: SINGLE_COLUMN,
  },
  {
    id: "exp-minimal-editorial",
    name: { tr: "Sade Editoryal", en: "Minimal Editorial" },
    description: {
      tr: "Çok sade, beyaz ağırlıklı editoryal düzen ve ATS dostu yapı.",
      en: "Clean, white-dominant design with large bold title and high readability.",
    },
    theme: {
      fontId: "inter",
      baseFontSize: 10,
      lineHeight: 1.4,
      headingScale: 1.1,
      headingStyle: "caps",
      headingAlign: "left",
      accent: "#111827",
      mutedColor: "#4b5563",
      sectionGap: 14,
      dateAlign: "inline",
    },
    page: { margins: { top: 20, right: 22, bottom: 20, left: 22 } },
    header: { align: "left", nameSizeDelta: 9 },
    outline: SINGLE_COLUMN,
  },
];

function buildPackages(presets: PresetDefinition[], locale: Locale): TemplatePackage[] {
  return presets.map((preset) => ({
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
      column: "full",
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

/** Şablonları seçili dilin başlıklarıyla üretir. */
export function builtInTemplates(locale: Locale): TemplatePackage[] {
  return buildPackages(PRESETS, locale);
}

export function experimentalTemplates(locale: Locale): TemplatePackage[] {
  return buildPackages(EXPERIMENTAL_PRESETS, locale);
}

export function allTemplates(locale: Locale): TemplatePackage[] {
  return [...builtInTemplates(locale), ...experimentalTemplates(locale)];
}

export function findTemplate(locale: Locale, id: string) {
  return allTemplates(locale).find((template) => template.id === id) ?? null;
}

