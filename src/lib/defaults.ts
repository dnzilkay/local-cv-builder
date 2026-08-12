import { createBlock, uid } from "@/lib/blocks";
import type {
  HeaderSettings,
  Locale,
  PageSetup,
  ProfileRecord,
  ResumeBlock,
  ResumeDocument,
  Theme,
} from "@/types/resume";

const now = () => new Date().toISOString();

export const defaultTheme: Theme = {
  fontId: "inter",
  typographyProfile: "standard",
  baseFontSize: 10,
  lineHeight: 1.35,
  headingScale: 1.2,
  headlineScale: 1.05,
  headlineItalic: false,
  sectionGap: 12,
  itemGap: 7,
  accent: "#1f3d68",
  textColor: "#111111",
  mutedColor: "#525252",
  headingStyle: "rule",
  headingColored: false,
  bulletChar: "•",
  dateAlign: "right",
  linkUnderline: false,
  sidebarBackground: null,
  sidebarSide: "right",
  sidebarTextColor: null,
  headingAlign: "left",
  headingBackground: false,
  headingBackgroundColor: null,
  headingBackgroundTextColor: null,
  headingAccentBar: false,
  nameCase: "normal",
  headerColored: false,
  contactLayout: "inline",
  contactIconsColored: false,
  headerBand: null,
  headerBandTextColor: null,
  headerPattern: "none",
  timelineMarker: "none",
  timelineLocationAlign: "item",
  tagStyle: "inline",
  pairStyle: "text",
  organizationColored: false,
  organizationItalic: false,
  entryOrder: "titleFirst",
};

export const defaultPage: PageSetup = {
  size: "a4",
  margins: { top: 16, right: 16, bottom: 16, left: 16 },
  columns: 1,
  sideColumnRatio: 0.32,
  columnGap: 8,
  maxPages: 1,
};

function defaultHeader(locale: Locale): HeaderSettings {
  const tr = locale === "tr";
  return {
    fullName: "",
    headline: "",
    align: "left",
    nameSizeDelta: 10,
    showHeadline: true,
    headlineLayout: "below",
    showContactIcons: true,
    separator: "·",
    photo: null,
    column: "full",
    fields: [
      { id: uid(), label: tr ? "E-posta" : "Email", value: "", href: "", visible: true },
      { id: uid(), label: tr ? "Telefon" : "Phone", value: "", href: "", visible: true },
      { id: uid(), label: tr ? "Konum" : "Location", value: "", href: "", visible: true },
      { id: uid(), label: "LinkedIn", value: "", href: "", visible: true },
      { id: uid(), label: "GitHub", value: "", href: "", visible: true },
    ],
  };
}

/** Yeni belgede sunulan başlangıç blokları; hepsi yeniden adlandırılabilir ve silinebilir. */
function starterBlocks(locale: Locale): ResumeBlock[] {
  const tr = locale === "tr";
  return [
    createBlock("text", tr ? "Profesyonel Özet" : "Professional Summary"),
    createBlock("timeline", tr ? "Deneyim" : "Experience"),
    createBlock("timeline", tr ? "Eğitim" : "Education"),
    createBlock("tags", tr ? "Yetkinlikler" : "Skills"),
  ];
}

function baseDocument(locale: Locale): ResumeDocument {
  const timestamp = now();
  return {
    schemaVersion: 2,
    id: uid(),
    title: locale === "tr" ? "Yeni Özgeçmiş" : "New Resume",
    locale,
    targetRole: "",
    createdAt: timestamp,
    updatedAt: timestamp,
    header: defaultHeader(locale),
    blocks: starterBlocks(locale),
    theme: { ...defaultTheme },
    page: { ...defaultPage, margins: { ...defaultPage.margins } },
    jobDescription: "",
    wizard: null,
  };
}

export function createBlankDocument(locale: Locale = "tr") {
  return baseDocument(locale);
}

export function createSampleDocument(locale: Locale = "tr"): ResumeDocument {
  const document = baseDocument(locale);
  const tr = locale === "tr";
  document.title = tr ? "Yazılım Mühendisi CV" : "Software Engineer Resume";
  document.targetRole = tr ? "Yazılım Mühendisi" : "Software Engineer";
  document.header = {
    ...document.header,
    fullName: "Ada Yılmaz",
    headline: tr ? "Full Stack Yazılım Mühendisi" : "Full Stack Software Engineer",
    fields: [
      { id: uid(), label: tr ? "E-posta" : "Email", value: "ada@example.com", href: "mailto:ada@example.com", visible: true },
      { id: uid(), label: tr ? "Telefon" : "Phone", value: "+90 555 000 00 00", href: "", visible: true },
      { id: uid(), label: tr ? "Konum" : "Location", value: tr ? "İstanbul, Türkiye" : "Istanbul, Türkiye", href: "", visible: true },
      { id: uid(), label: "LinkedIn", value: "linkedin.com/in/adayilmaz", href: "https://linkedin.com/in/adayilmaz", visible: true },
      { id: uid(), label: "GitHub", value: "github.com/adayilmaz", href: "https://github.com/adayilmaz", visible: true },
    ],
  };

  const summary = createBlock("text", tr ? "Profesyonel Özet" : "Professional Summary");
  summary.content = {
    kind: "text",
    text: tr
      ? "Kullanıcı ihtiyaçlarını ölçülebilir ürün sonuçlarına dönüştüren yazılım mühendisi. TypeScript, React ve Python ile erişilebilir web uygulamaları geliştiriyorum."
      : "Software engineer turning user needs into measurable product outcomes. I build accessible web applications with TypeScript, React, and Python.",
  };

  const experience = createBlock("timeline", tr ? "Deneyim" : "Experience");
  experience.content = {
    kind: "timeline",
    items: [
      {
        id: uid(),
        title: tr ? "Full Stack Yazılım Mühendisi" : "Full Stack Software Engineer",
        organization: "Northstar Labs",
        location: tr ? "İstanbul · Hibrit" : "Istanbul · Hybrid",
        startDate: tr ? "Haz 2024" : "Jun 2024",
        endDate: tr ? "Devam" : "Present",
        url: "",
        description: "",
        highlights: tr
          ? [
              "Ürün akışlarını React ve TypeScript ile yeniden kurarak sayfa açılış süresini %28 iyileştirdim.",
              "Ürün ve tasarım ekipleriyle çalışarak 3 ana kullanıcı akışını sadeleştirdim.",
              "Otomatik test kapsamını %45'ten %82'ye çıkardım.",
            ]
          : [
              "Improved page load time by 28% while rebuilding product flows with React and TypeScript.",
              "Partnered with product and design to simplify 3 core user journeys.",
              "Raised automated test coverage from 45% to 82%.",
            ],
      },
      {
        id: uid(),
        title: tr ? "Yazılım Geliştirici" : "Software Developer",
        organization: "Mavi Yazılım",
        location: "Ankara",
        startDate: tr ? "Şub 2023" : "Feb 2023",
        endDate: tr ? "May 2024" : "May 2024",
        url: "",
        description: "",
        highlights: tr
          ? ["Node.js servislerinde ortalama yanıt süresini 420 ms'den 180 ms'ye düşürdüm."]
          : ["Cut average response time in Node.js services from 420 ms to 180 ms."],
      },
    ],
  };

  const education = createBlock("timeline", tr ? "Eğitim" : "Education");
  education.content = {
    kind: "timeline",
    items: [
      {
        id: uid(),
        title: tr ? "Bilgisayar Mühendisliği, Lisans" : "B.Sc. in Computer Engineering",
        organization: tr ? "Örnek Üniversitesi" : "Example University",
        location: tr ? "Türkiye" : "Türkiye",
        startDate: "2021",
        endDate: "2025",
        url: "",
        description: "",
        highlights: [],
      },
    ],
  };

  const skills = createBlock("tags", tr ? "Yetkinlikler" : "Skills");
  skills.content = {
    kind: "tags",
    groups: [
      { id: uid(), label: tr ? "Diller" : "Languages", tags: ["TypeScript", "Python", "SQL"] },
      { id: uid(), label: "Web", tags: ["React", "Next.js", "Node.js"] },
      { id: uid(), label: tr ? "Araçlar" : "Tools", tags: ["Git", "Docker", "PostgreSQL"] },
    ],
  };

  const projects = createBlock("timeline", tr ? "Projeler" : "Projects");
  projects.content = {
    kind: "timeline",
    items: [
      {
        id: uid(),
        title: "Local CV Builder",
        organization: tr ? "Açık kaynak" : "Open source",
        location: "",
        startDate: "2026",
        endDate: "",
        url: "github.com/example/local-cv-builder",
        description: "",
        highlights: [
          tr
            ? "Tarayıcıda çalışan, sunucusuz ve ATS odaklı CV oluşturucu geliştirdim."
            : "Built a browser-only, backend-free resume builder focused on ATS parseability.",
        ],
      },
    ],
  };

  const languages = createBlock("pairs", tr ? "Diller" : "Languages");
  languages.content = {
    kind: "pairs",
    pairs: [
      { id: uid(), name: tr ? "Türkçe" : "Turkish", detail: tr ? "Ana dil" : "Native", meta: "", url: "" },
      { id: uid(), name: tr ? "İngilizce" : "English", detail: "C1", meta: "", url: "" },
    ],
  };

  document.blocks = [summary, experience, education, skills, projects, languages];
  return document;
}

export function duplicateDocument(source: ResumeDocument): ResumeDocument {
  const copy = structuredClone(source);
  copy.id = uid();
  copy.title = `${source.title} — ${source.locale === "tr" ? "Kopya" : "Copy"}`;
  copy.createdAt = now();
  copy.updatedAt = copy.createdAt;
  copy.blocks = copy.blocks.map((block) => ({ ...block, id: uid() }));
  return copy;
}

/**
 * Bir belgeyi tekrar kullanılabilir profile dönüştürür. Belge içeriği bağımsız
 * bir kopya olarak saklanır (yeni kimlikler); böylece profil ile kaynak CV daha
 * sonra birbirinden bağımsız değişir.
 */
export function documentToProfile(source: ResumeDocument, name: string): ProfileRecord {
  const document = structuredClone(source);
  document.id = uid();
  document.createdAt = now();
  document.updatedAt = document.createdAt;
  document.blocks = document.blocks.map((block) => ({ ...block, id: uid() }));
  return {
    id: uid(),
    name: name.trim() || source.title || "Profil",
    createdAt: now(),
    updatedAt: now(),
    document,
  };
}

/**
 * Profilden yeni bir belge üretir. `duplicateDocument`'tan farkı, başlığa "Kopya"
 * eki koymamasıdır: profil zaten yeni CV'nin başlangıç noktasıdır.
 */
export function profileToDocument(profile: ProfileRecord): ResumeDocument {
  const document = structuredClone(profile.document);
  document.id = uid();
  document.createdAt = now();
  document.updatedAt = document.createdAt;
  document.blocks = document.blocks.map((block) => ({ ...block, id: uid() }));
  return document;
}

export function createDocumentVariant(
  source: ResumeDocument,
  input: { title: string; targetRole: string; jobDescription: string },
): ResumeDocument {
  const variant = duplicateDocument(source);
  variant.title = input.title.trim() || variant.title;
  variant.targetRole = input.targetRole.trim();
  variant.jobDescription = input.jobDescription.trim();
  return variant;
}
