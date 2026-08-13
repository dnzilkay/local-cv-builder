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
  quality: {
    ats: "maximum" | "strong" | "balanced";
    purpose: { tr: string; en: string };
    note: { tr: string; en: string };
    longContent: boolean;
  };
};

export type TemplateQuality = {
  ats: PresetDefinition["quality"]["ats"];
  purpose: string;
  note: string;
  longContent: boolean;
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

const PROFESSIONAL_GREY: OutlineEntry[] = [
  SUMMARY,
  EXPERIENCE,
  EDUCATION,
  PROJECTS,
  { ...SKILLS, style: { tagStyle: "grid", columns: 3 } },
  { ...LANGUAGES, style: { pairStyle: "plain", columns: 2 } },
  { ...CERTIFICATES, style: { pairStyle: "text", columns: 2 } },
];

/*
 * Galeri birkaç güçlü temelle sınırlıdır. Her şablon farklı bir
 * kullanım kararı taşır; yalnızca renk veya küçük tipografi farklarıyla çoğalan
 * varyantlar kullanıcıyı editördeki ayrıntı ayarlarına yönlendirir.
 */
const PRESETS: PresetDefinition[] = [
  {
    id: "ats-single",
    name: { tr: "ATS Sade", en: "ATS Simple" },
    description: {
      tr: "Rafine sans tipografi, güçlü hiyerarşi ve tek sütunlu güvenli okuma sırası.",
      en: "Refined sans-serif typography, strong hierarchy and a safe single-column reading order.",
    },
    theme: {
      typographyProfile: "editorial",
      baseFontSize: 10.5,
      lineHeight: 1.42,
      headingScale: 1.22,
      headlineScale: 1.08,
      sectionGap: 18,
      itemGap: 7,
      accent: "#244a67",
      textColor: "#17212b",
      mutedColor: "#53606b",
      headingStyle: "caps-rule",
      headingColored: true,
      nameCase: "upper",
      bulletChar: "•",
      entryOrder: "organizationFirst",
    },
    page: { margins: { top: 18, right: 20, bottom: 18, left: 20 } },
    header: { nameSizeDelta: 15, showContactIcons: false, separator: "·" },
    outline: SINGLE_COLUMN,
    quality: {
      ats: "maximum",
      purpose: {
        tr: "Başvuru sistemleri ve içerik yoğun CV'ler",
        en: "Application systems and content-heavy resumes",
      },
      note: {
        tr: "Tek sütunlu doğrusal okuma sırası, grafik seviye göstergesi yok.",
        en: "Single-column reading order with no graphical proficiency meters.",
      },
      longContent: true,
    },
  },
  {
    id: "modern",
    name: { tr: "Modern", en: "Modern" },
    description: {
      tr: "Lacivert başlık bandı, net tipografi ve çağdaş bölüm vurguları.",
      en: "A navy header band, crisp typography and contemporary section accents.",
    },
    theme: {
      baseFontSize: 10.25,
      lineHeight: 1.4,
      headingScale: 1.16,
      headlineScale: 1.08,
      sectionGap: 18,
      itemGap: 7,
      textColor: "#172033",
      mutedColor: "#5d687a",
      tagStyle: "outline",
      organizationColored: true,
      accent: "#2563a6",
      headingColored: true,
      headingStyle: "caps-short-rule",
      headerBand: "#17324d",
      headerBandTextColor: "#ffffff",
      contactLayout: "grid",
    },
    page: { margins: { top: 16, right: 18, bottom: 18, left: 18 } },
    header: {
      nameSizeDelta: 13,
      photo: { shape: "portrait-rounded", size: 24, position: "right" },
    },
    outline: SINGLE_COLUMN,
    quality: {
      ats: "strong",
      purpose: {
        tr: "Genel profesyonel ve teknoloji başvuruları",
        en: "General professional and technology applications",
      },
      note: {
        tr: "Vurgu rengi ve çipler kullanır; metin sırası yine tek sütundur.",
        en: "Uses accent colour and chips while keeping a linear text order.",
      },
      longContent: true,
    },
  },
  {
    id: "corporate",
    name: { tr: "Kurumsal", en: "Corporate" },
    description: {
      tr: "Solda lacivert bilgi kolonu; ciddi, dengeli ve kolay taranan bir düzen.",
      en: "A navy information column on the left; restrained, balanced and easy to scan.",
    },
    theme: {
      baseFontSize: 10.25,
      lineHeight: 1.4,
      headingScale: 1.18,
      headlineScale: 1.08,
      accent: "#9b7543",
      textColor: "#18212b",
      mutedColor: "#5d6670",
      organizationColored: true,
      pairStyle: "text",
      tagStyle: "inline",
      sectionGap: 16,
      itemGap: 7,
      sidebarBackground: "#17324d",
      sidebarSide: "left",
      sidebarTextColor: "#ffffff",
      headingStyle: "caps",
      headingAccentBar: true,
      contactLayout: "stacked",
    },
    page: { columns: 2, sideColumnRatio: 0.32, columnGap: 14 },
    header: {
      column: "side-if-no-photo",
      nameSizeDelta: 12,
      photo: { shape: "portrait-rounded", size: 28, position: "side" },
    },
    outline: TWO_COLUMN,
    quality: {
      ats: "balanced",
      purpose: {
        tr: "Kısa-orta uzunlukta, hızlı taranan kurumsal CV'ler",
        en: "Short-to-medium corporate resumes designed for quick scanning",
      },
      note: {
        tr: "İki sütun görsel taramayı güçlendirir; en katı ayrıştırıcılar için tek sütunu seç.",
        en: "Two columns improve visual scanning; choose one column for strict parsers.",
      },
      longContent: false,
    },
  },
  {
    id: "professional-grey",
    name: { tr: "Profesyonel Gri", en: "Professional Grey" },
    description: {
      tr: "Açık gri başlık alanı, ortalı bölüm şeritleri ve solda tarih rayı.",
      en: "A soft grey header, centred section bars and a left-hand date rail.",
    },
    theme: {
      fontId: "source-serif-4",
      baseFontSize: 10.25,
      lineHeight: 1.34,
      headingScale: 1.08,
      headlineScale: 1.04,
      sectionGap: 13,
      itemGap: 6,
      accent: "#545b60",
      textColor: "#41464b",
      mutedColor: "#62686d",
      headingStyle: "plain",
      headingAlign: "center",
      headingBackground: true,
      headingBackgroundColor: "#dcddd9",
      headingBackgroundTextColor: "#41464b",
      headerBand: "#d6d7d3",
      headerBandTextColor: "#41464b",
      contactLayout: "grid",
      dateAlign: "left",
      timelineLocationAlign: "left",
      tagStyle: "grid",
      pairStyle: "plain",
      entryOrder: "organizationFirst",
    },
    page: { margins: { top: 15, right: 18, bottom: 18, left: 18 } },
    header: {
      nameSizeDelta: 9,
      photo: { shape: "circle", size: 28, position: "left" },
    },
    outline: PROFESSIONAL_GREY,
    quality: {
      ats: "strong",
      purpose: {
        tr: "Satış, yönetim ve deneyimi hızlı taratmak isteyen profesyoneller",
        en: "Sales, management and professionals who need scannable experience",
      },
      note: {
        tr: "Referans görselin yerleşimini CV içeriğine uyarlar; dil seviyelerini grafikleştirmez.",
        en: "Adapts the reference layout to resume content without graphical language meters.",
      },
      longContent: false,
    },
  },
  {
    id: "serif-classic",
    name: { tr: "Klasik", en: "Classic" },
    description: {
      tr: "LaTeX esintili yayın tipografisi, sakin renkler ve belirgin editoryal hiyerarşi.",
      en: "LaTeX-inspired publishing typography, restrained colour and a clear editorial hierarchy.",
    },
    theme: {
      fontId: "source-serif-4",
      typographyProfile: "editorial",
      baseFontSize: 10.5,
      lineHeight: 1.42,
      headingScale: 1.2,
      headlineScale: 1.04,
      sectionGap: 18,
      itemGap: 7,
      headingStyle: "rule",
      headingAlign: "left",
      headingColored: true,
      accent: "#2f4f7f",
      textColor: "#171717",
      mutedColor: "#333333",
      bulletChar: "-",
      nameCase: "upper",
      headerColored: true,
      entryOrder: "organizationFirst",
    },
    page: { margins: { top: 18, right: 20, bottom: 18, left: 20 } },
    header: {
      align: "center",
      nameSizeDelta: 17,
      showHeadline: false,
      showContactIcons: false,
      separator: "|",
    },
    outline: SINGLE_COLUMN,
    quality: {
      ats: "strong",
      purpose: {
        tr: "Akademik, hukuk ve geleneksel sektör başvuruları",
        en: "Academic, legal and traditional-sector applications",
      },
      note: {
        tr: "Serif tipografiye rağmen doğrusal tek sütunlu okuma sırasını korur.",
        en: "Keeps a linear single-column reading order with serif typography.",
      },
      longContent: false,
    },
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
      nameSizeDelta: 10,
      showHeadline: true,
      headlineLayout: "below",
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

export function allTemplates(locale: Locale): TemplatePackage[] {
  return builtInTemplates(locale);
}

export function findTemplate(locale: Locale, id: string): TemplatePackage | null {
  return allTemplates(locale).find((template) => template.id === id) ?? null;
}

export function templateQuality(locale: Locale, id: string): TemplateQuality | null {
  const preset = PRESETS.find((candidate) => candidate.id === id);
  if (!preset) return null;
  return {
    ats: preset.quality.ats,
    purpose: preset.quality.purpose[locale],
    note: preset.quality.note[locale],
    longContent: preset.quality.longContent,
  };
}
