import { createBlock, uid } from "@/lib/blocks";
import { defaultPage, defaultTheme } from "@/lib/defaults";
import { resumeDocumentSchema } from "@/lib/resume-schema";
import { organizeSuggestedSkillGroups } from "@/lib/wizard-document";
import type { ContactField, ResumeBlock, ResumeDocument } from "@/types/resume";

/**
 * v1 belge biçimi: sabit bölüm anahtarları ve LaTeX şablonu. Yalnızca migration için
 * tutulur; uygulamanın geri kalanı bu şekli tanımaz.
 */
type LegacyEntry = {
  id?: string;
  title?: string;
  organization?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  url?: string;
  highlights?: string[];
};

type LegacySimpleItem = {
  id?: string;
  name?: string;
  detail?: string;
  date?: string;
  url?: string;
};

type LegacyDocument = {
  schemaVersion?: number;
  id?: string;
  title?: string;
  locale?: "tr" | "en";
  targetRole?: string;
  createdAt?: string;
  updatedAt?: string;
  contact?: Record<string, string>;
  summary?: string;
  experience?: LegacyEntry[];
  education?: LegacyEntry[];
  projects?: LegacyEntry[];
  skills?: Array<{ id?: string; name?: string; items?: string[] }>;
  certifications?: LegacySimpleItem[];
  languages?: LegacySimpleItem[];
  awards?: LegacySimpleItem[];
  customSections?: Array<{ id?: string; title?: string; items?: LegacySimpleItem[] }>;
  sectionOrder?: string[];
  visibleSections?: Record<string, boolean>;
  jobDescription?: string;
  template?: { accent?: string; fontSize?: number };
};

const legacyLabels: Record<string, { tr: string; en: string }> = {
  summary: { tr: "Profesyonel Özet", en: "Professional Summary" },
  experience: { tr: "Deneyim", en: "Experience" },
  education: { tr: "Eğitim", en: "Education" },
  projects: { tr: "Projeler", en: "Projects" },
  skills: { tr: "Yetkinlikler", en: "Skills" },
  certifications: { tr: "Sertifikalar", en: "Certifications" },
  languages: { tr: "Diller", en: "Languages" },
  awards: { tr: "Ödüller", en: "Awards" },
};

function toTimelineItems(entries: LegacyEntry[] = []) {
  return entries.map((entry) => ({
    id: entry.id ?? uid(),
    title: entry.title ?? "",
    organization: entry.organization ?? "",
    location: entry.location ?? "",
    startDate: entry.startDate ?? "",
    endDate: entry.endDate ?? "",
    url: entry.url ?? "",
    description: "",
    highlights: (entry.highlights ?? []).filter((line) => line.trim().length > 0),
  }));
}

function toPairs(items: LegacySimpleItem[] = []) {
  return items.map((item) => ({
    id: item.id ?? uid(),
    name: item.name ?? "",
    detail: item.detail ?? "",
    meta: item.date ?? "",
    url: item.url ?? "",
  }));
}

function migrateFromV1(legacy: LegacyDocument): ResumeDocument {
  const locale = legacy.locale === "en" ? "en" : "tr";
  const label = (key: string) => legacyLabels[key]?.[locale] ?? key;
  const contact = legacy.contact ?? {};
  const contactLabels: Record<string, { tr: string; en: string }> = {
    email: { tr: "E-posta", en: "Email" },
    phone: { tr: "Telefon", en: "Phone" },
    location: { tr: "Konum", en: "Location" },
    website: { tr: "Web sitesi", en: "Website" },
    linkedin: { tr: "LinkedIn", en: "LinkedIn" },
    github: { tr: "GitHub", en: "GitHub" },
  };

  const fields: ContactField[] = Object.entries(contactLabels).map(([key, labels]) => ({
    id: uid(),
    label: labels[locale],
    value: contact[key] ?? "",
    href: "",
    visible: true,
  }));

  const blocks: ResumeBlock[] = [];
  const order = legacy.sectionOrder?.length
    ? legacy.sectionOrder
    : ["summary", "experience", "education", "projects", "skills", "certifications", "languages", "awards", "custom"];

  for (const key of order) {
    const visible = legacy.visibleSections?.[key] ?? true;
    if (key === "summary") {
      const block = createBlock("text", label(key));
      block.visible = visible;
      block.content = { kind: "text", text: legacy.summary ?? "" };
      blocks.push(block);
    } else if (key === "experience" || key === "education" || key === "projects") {
      const block = createBlock("timeline", label(key));
      block.visible = visible;
      block.content = { kind: "timeline", items: toTimelineItems(legacy[key]) };
      blocks.push(block);
    } else if (key === "skills") {
      const block = createBlock("tags", label(key));
      block.visible = visible;
      block.content = {
        kind: "tags",
        groups: (legacy.skills ?? []).map((group) => ({
          id: group.id ?? uid(),
          label: group.name ?? "",
          tags: group.items ?? [],
        })),
      };
      blocks.push(block);
    } else if (key === "certifications" || key === "languages" || key === "awards") {
      const block = createBlock("pairs", label(key));
      block.visible = visible;
      block.content = { kind: "pairs", pairs: toPairs(legacy[key]) };
      blocks.push(block);
    } else if (key === "custom") {
      for (const custom of legacy.customSections ?? []) {
        const block = createBlock("pairs", custom.title ?? "");
        block.visible = visible;
        block.content = { kind: "pairs", pairs: toPairs(custom.items) };
        blocks.push(block);
      }
    }
  }

  const timestamp = new Date().toISOString();
  return {
    schemaVersion: 2,
    id: legacy.id ?? uid(),
    title: legacy.title || (locale === "tr" ? "Yeni Özgeçmiş" : "New Resume"),
    locale,
    targetRole: legacy.targetRole ?? "",
    createdAt: legacy.createdAt ?? timestamp,
    updatedAt: timestamp,
    header: {
      fullName: contact.fullName ?? "",
      headline: contact.headline ?? "",
      fields,
      align: "left",
      nameSizeDelta: 8,
      showHeadline: true,
      headlineLayout: "below",
      showContactIcons: false,
      separator: "·",
      photo: null,
      column: "full",
    },
    blocks,
    theme: {
      ...defaultTheme,
      accent: /^#[0-9a-fA-F]{6}$/.test(legacy.template?.accent ?? "")
        ? (legacy.template?.accent as string)
        : defaultTheme.accent,
      baseFontSize: legacy.template?.fontSize ?? defaultTheme.baseFontSize,
    },
    page: { ...defaultPage, margins: { ...defaultPage.margins } },
    jobDescription: legacy.jobDescription ?? "",
    wizard: null,
  };
}

/**
 * Bilinmeyen veya eski belgeleri güncel şemaya taşır. Doğrulanamayan belge için
 * `null` döner; çağıran taraf kullanıcıya hata gösterir, veriyi sessizce silmez.
 */
export function migrateDocument(input: unknown): ResumeDocument | null {
  if (!input || typeof input !== "object") return null;
  const candidate = input as { schemaVersion?: number };
  const upgraded =
    candidate.schemaVersion === 2 ? input : migrateFromV1(input as LegacyDocument);
  const parsed = resumeDocumentSchema.safeParse(upgraded);
  return parsed.success ? organizeSuggestedSkillGroups(parsed.data) : null;
}
