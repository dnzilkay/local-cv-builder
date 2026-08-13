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
  document.title = tr ? "Deniz İlkay CV" : "Deniz İlkay Resume";
  document.targetRole = tr ? "Yazılım Geliştirici" : "Software Developer";
  document.page = { ...document.page, maxPages: 1 };
  document.header = {
    ...document.header,
    fullName: "Deniz İlkay",
    headline: tr ? "Full-Stack Yazılım Geliştirici" : "Full-Stack Software Developer",
    fields: [
      { id: uid(), label: tr ? "E-posta" : "Email", value: "dnzilkay1@gmail.com", href: "mailto:dnzilkay1@gmail.com", visible: true },
      { id: uid(), label: tr ? "Konum" : "Location", value: tr ? "İstanbul, Türkiye" : "Istanbul, Türkiye", href: "", visible: true },
      { id: uid(), label: "LinkedIn", value: "linkedin.com/in/denizilkay", href: "https://linkedin.com/in/denizilkay", visible: true },
      { id: uid(), label: "GitHub", value: "github.com/dnzilkay", href: "https://github.com/dnzilkay", visible: true },
      { id: uid(), label: tr ? "Web sitesi" : "Website", value: "dnzilkay.com", href: "https://www.dnzilkay.com", visible: true },
    ],
  };

  const summary = createBlock("text", tr ? "Profesyonel Özet" : "Professional Summary");
  summary.content = {
    kind: "text",
    text: tr
      ? "Web, mobil ve LLM destekli ürünler geliştiren Bilgisayar Mühendisliği öğrencisiyim."
      : "Computer Engineering student building web, mobile, and LLM-powered products.",
  };

  const experience = createBlock("timeline", tr ? "Deneyim" : "Experience");
  experience.content = {
    kind: "timeline",
    items: [
      {
        id: uid(),
        title: tr ? "Web & Robotik Geliştirici" : "Web & Robotics Developer",
        organization: "NCT Robotik",
        location: tr ? "İstanbul" : "Istanbul",
        startDate: tr ? "Kas 2025" : "Nov 2025",
        endDate: tr ? "Ara 2025" : "Dec 2025",
        url: "",
        description: "",
        highlights: tr
          ? [
              "Robotik web arayüzleri geliştirdim ve ROS iletişimini entegre ettim.",
            ]
          : [
              "Built robotic web interfaces and integrated ROS communication.",
            ],
      },
      {
        id: uid(),
        title: tr ? "Bilgisayar Mühendisliği Stajyeri" : "Computer Engineering Intern",
        organization: tr ? "Redline Uydu Sistemleri" : "Redline Satellite Systems",
        location: tr ? "İstanbul" : "Istanbul",
        startDate: tr ? "Oca 2023" : "Jan 2023",
        endDate: tr ? "Mar 2023" : "Mar 2023",
        url: "",
        description: "",
        highlights: tr
          ? ["Mobil uygulama ve UI/UX bileşenleri geliştirdim."]
          : ["Developed mobile application and UI/UX components."],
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
        organization: tr ? "Pamukkale Üniversitesi" : "Pamukkale University",
        location: tr ? "Denizli, Türkiye" : "Denizli, Türkiye",
        startDate: tr ? "Eyl 2022" : "Sep 2022",
        endDate: tr ? "Tem 2026" : "Jul 2026",
        url: "",
        description: "",
        highlights: [tr ? "Çoklu ajan sistemi lisans teziyle bölüm ikinciliği." : "Department runner-up with a multi-agent systems thesis."],
      },
    ],
  };

  const skills = createBlock("tags", tr ? "Yetkinlikler" : "Skills");
  skills.content = {
    kind: "tags",
    groups: [
      { id: uid(), label: "Web", tags: ["Next.js", "React", "TypeScript", "Node.js", "PostgreSQL"] },
      { id: uid(), label: tr ? "Mobil & Yapay Zekâ" : "Mobile & AI", tags: ["SwiftUI", "Python", "LangChain", "Git"] },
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
        url: "github.com/dnzilkay/local-cv-builder",
        description: "",
        highlights: [
          tr
            ? "Next.js ve TypeScript ile sunucusuz, ATS odaklı açık kaynak CV oluşturucu geliştirdim."
            : "Built an open-source, backend-free ATS resume builder with Next.js and TypeScript.",
        ],
      },
      {
        id: uid(),
        title: tr ? "Eczanem Yanımda" : "Eczanem Yanımda",
        organization: "App Store",
        location: "",
        startDate: "2026",
        endDate: "",
        url: "apps.apple.com/app/id6759851143",
        description: "",
        highlights: [
          tr
            ? "Nöbetçi eczane ve ilaç hatırlatma özellikli çok dilli iOS/iPadOS uygulamasını yayımladım."
            : "Published a multilingual iOS/iPadOS app for on-duty pharmacies and medication reminders.",
        ],
      },
    ],
  };

  const languages = createBlock("pairs", tr ? "Diller" : "Languages");
  languages.content = {
    kind: "pairs",
    pairs: [
      { id: uid(), name: tr ? "Türkçe" : "Turkish", detail: tr ? "Ana dil" : "Native", meta: "", url: "" },
      { id: uid(), name: tr ? "İngilizce" : "English", detail: tr ? "Profesyonel" : "Professional", meta: "", url: "" },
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
