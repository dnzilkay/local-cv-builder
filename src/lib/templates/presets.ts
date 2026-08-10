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

/*
 * Galeri bilinçli olarak dört güçlü temelle sınırlıdır. Her şablon farklı bir
 * kullanım kararı taşır; yalnızca renk veya küçük tipografi farklarıyla çoğalan
 * varyantlar kullanıcıyı editördeki ayrıntı ayarlarına yönlendirir.
 */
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
      tr: "Temiz tipografi, kontrollü vurgu rengi ve belirgin bölüm başlıkları.",
      en: "Clean typography, controlled accent colour and distinctive section headings.",
    },
    theme: {
      tagStyle: "pill",
      organizationColored: true,
      accent: "#0f766e",
      headingColored: true,
      // Düz başlık, kurum adıyla aynı renkte ve ağırlıkta kalıp bölüm sınırlarını
      // siliyordu; büyük harf ve alt çizgi başlığı içerikten ayırır.
      headingStyle: "caps",
      headingAccentBar: true,
      sectionGap: 14,
    },
    page: { margins: { top: 18, right: 18, bottom: 18, left: 18 } },
    header: { nameSizeDelta: 9 },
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
      tr: "Sağda açık gri yan sütun; ciddi, dengeli ve kolay taranan bir düzen.",
      en: "A pale grey right sidebar; restrained, balanced and easy to scan.",
    },
    theme: {
      organizationColored: true,
      pairStyle: "text",
      tagStyle: "inline",
      sectionGap: 10,
      itemGap: 6,
      sidebarBackground: "#f1f2f0",
      sidebarSide: "right",
      headingStyle: "rule",
    },
    page: { columns: 2, sideColumnRatio: 0.33, columnGap: 9 },
    header: {},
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
      bulletChar: "-",
      nameCase: "upper",
    },
    page: { margins: { top: 22, right: 24, bottom: 22, left: 24 } },
    header: { align: "center", nameSizeDelta: 7 },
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
      nameSizeDelta: 8,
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
