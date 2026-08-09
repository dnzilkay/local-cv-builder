import { createBlock, createTimelineItem, uid } from "@/lib/blocks";
import { createBlankDocument } from "@/lib/defaults";
import { extractPdfText } from "@/lib/pdf";
import { normalizeText } from "@/lib/text";
import type {
  BlockKind,
  ContactField,
  Locale,
  ResumeBlock,
  ResumeDocument,
  TimelineItem,
} from "@/types/resume";

export const MAX_RESUME_IMPORT_BYTES = 20 * 1024 * 1024;

export type ResumeImportWarning = "name" | "contact" | "sections" | "review";

export type ResumeImportAnalysis = {
  document: ResumeDocument;
  contactCount: number;
  lineCount: number;
  sectionTitles: string[];
  warnings: ResumeImportWarning[];
};

type SectionId =
  | "summary"
  | "experience"
  | "education"
  | "projects"
  | "skills"
  | "certifications"
  | "languages"
  | "awards"
  | "volunteering"
  | "publications"
  | "interests"
  | "references";

type SectionDefinition = {
  id: SectionId;
  kind: BlockKind;
  titles: Record<Locale, string>;
  aliases: string[];
};

const SECTIONS: SectionDefinition[] = [
  { id: "summary", kind: "text", titles: { tr: "Profesyonel Özet", en: "Professional Summary" }, aliases: ["özet", "profesyonel özet", "kariyer özeti", "profil", "hakkımda", "summary", "professional summary", "profile", "about me", "career objective", "objective"] },
  { id: "experience", kind: "timeline", titles: { tr: "Deneyim", en: "Experience" }, aliases: ["deneyim", "iş deneyimi", "profesyonel deneyim", "çalışma geçmişi", "kariyer geçmişi", "experience", "work experience", "professional experience", "employment history", "career history"] },
  { id: "education", kind: "timeline", titles: { tr: "Eğitim", en: "Education" }, aliases: ["eğitim", "eğitim bilgileri", "akademik geçmiş", "education", "academic background", "qualifications"] },
  { id: "projects", kind: "timeline", titles: { tr: "Projeler", en: "Projects" }, aliases: ["projeler", "kişisel projeler", "seçilmiş projeler", "projects", "personal projects", "selected projects"] },
  { id: "skills", kind: "tags", titles: { tr: "Yetkinlikler", en: "Skills" }, aliases: ["yetkinlikler", "beceriler", "teknik yetkinlikler", "teknolojiler", "skills", "technical skills", "core skills", "technologies", "competencies"] },
  { id: "certifications", kind: "pairs", titles: { tr: "Sertifikalar", en: "Certifications" }, aliases: ["sertifikalar", "sertifikalar ve eğitimler", "certifications", "certificates", "licenses and certifications"] },
  { id: "languages", kind: "pairs", titles: { tr: "Diller", en: "Languages" }, aliases: ["diller", "yabancı diller", "languages", "language skills"] },
  { id: "awards", kind: "pairs", titles: { tr: "Ödüller", en: "Awards" }, aliases: ["ödüller", "başarılar", "awards", "honors", "honours", "achievements"] },
  { id: "volunteering", kind: "timeline", titles: { tr: "Gönüllü Çalışmalar", en: "Volunteering" }, aliases: ["gönüllülük", "gönüllü çalışmalar", "sosyal sorumluluk", "volunteering", "volunteer experience", "community involvement"] },
  { id: "publications", kind: "pairs", titles: { tr: "Yayınlar", en: "Publications" }, aliases: ["yayınlar", "makaleler", "publications", "articles"] },
  { id: "interests", kind: "bullets", titles: { tr: "İlgi Alanları", en: "Interests" }, aliases: ["ilgi alanları", "hobiler", "interests", "hobbies"] },
  { id: "references", kind: "pairs", titles: { tr: "Referanslar", en: "References" }, aliases: ["referanslar", "references"] },
];

const SECTION_BY_HEADING = new Map(
  SECTIONS.flatMap((section) => section.aliases.map((alias) => [normalizeText(alias), section] as const)),
);

const EMAIL_PATTERN = /[\w.+-]+@[\w.-]+\.[\p{L}]{2,}/iu;
const PHONE_PATTERN = /(?:\+?\d[\d\s().-]{7,}\d)/;
const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s]+|(?:linkedin|github)\.com\/[^\s]+/giu;
const DATE_HINT = /\b(?:19|20)\d{2}\b|\bpresent\b|\bcurrent\b|\bdevam\b|\bhâlen\b|\bhalen\b/iu;
const BULLET_PREFIX = /^\s*(?:[•●▪◦‣⁃*-]|\d+[.)])\s*/u;

/** PDF ve düz metin dosyalarını tamamen tarayıcı içinde okunabilir metne dönüştürür. */
export async function extractResumeFileText(file: File, locale: Locale): Promise<string> {
  if (file.size === 0) throw new Error(locale === "tr" ? "Seçilen dosya boş." : "The selected file is empty.");
  if (file.size > MAX_RESUME_IMPORT_BYTES) {
    throw new Error(locale === "tr" ? "Dosya 20 MB sınırını aşıyor." : "The file exceeds the 20 MB limit.");
  }

  const lowerName = file.name.toLocaleLowerCase("en");
  if (file.type === "application/pdf" || lowerName.endsWith(".pdf")) {
    return extractPdfText(new Uint8Array(await file.arrayBuffer()));
  }
  if (file.type.startsWith("text/") || lowerName.endsWith(".txt") || lowerName.endsWith(".md")) {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    if (!text.trim()) throw new Error(locale === "tr" ? "Dosyada okunabilir metin bulunamadı." : "No readable text was found in the file.");
    return text;
  }

  throw new Error(
    locale === "tr"
      ? "Bu dosya türü desteklenmiyor. PDF veya düz metin (.txt) kullanabilirsin."
      : "This file type is not supported. Use a PDF or plain-text (.txt) file.",
  );
}

/**
 * CV metnini tahmin üretmeden, yalnızca görünür başlık ve örüntülerle ayrıştırır.
 * Emin olunamayan satırlar silinmez; en yakın bölümde düzenlenebilir metin olarak
 * korunur. Bu nedenle yerel aktarımın başarısız olması veri kaybına dönüşmez.
 */
export function analyzeResumeText(source: string, locale: Locale): ResumeImportAnalysis {
  const lines = cleanLines(source);
  if (!lines.some(Boolean)) {
    throw new Error(locale === "tr" ? "Aktarılacak metin boş." : "There is no text to import.");
  }

  const sectionStarts = lines.flatMap((line, index) => {
    const section = sectionForHeading(line);
    return section ? [{ index, section }] : [];
  });
  const firstSectionIndex = sectionStarts[0]?.index ?? lines.length;
  const headerLines = lines.slice(0, firstSectionIndex).filter(Boolean);
  const header = parseHeader(headerLines, locale);
  const document = createBlankDocument(locale);

  document.header = {
    ...document.header,
    fullName: header.name,
    headline: header.headline,
    fields: header.fields.length ? header.fields : document.header.fields,
  };
  document.targetRole = header.headline;
  document.title = header.name
    ? `${header.name} ${locale === "tr" ? "CV" : "Resume"}`
    : locale === "tr" ? "Aktarılan CV" : "Imported Resume";

  const blocks = sectionStarts.map(({ index, section }, sectionIndex) => {
    const nextIndex = sectionStarts[sectionIndex + 1]?.index ?? lines.length;
    return createImportedBlock(section, lines.slice(index + 1, nextIndex), locale);
  }).filter((block): block is ResumeBlock => Boolean(block));

  if (blocks.length === 0) {
    const fallback = createBlock("text", locale === "tr" ? "Aktarılan İçerik" : "Imported Content");
    fallback.content = { kind: "text", text: lines.filter(Boolean).join("\n") };
    document.blocks = [fallback];
  } else {
    document.blocks = blocks;
  }

  const warnings: ResumeImportWarning[] = ["review"];
  if (!header.name) warnings.unshift("name");
  if (header.fields.length === 0) warnings.unshift("contact");
  if (sectionStarts.length === 0) warnings.unshift("sections");

  return {
    document,
    contactCount: header.fields.length,
    lineCount: lines.filter(Boolean).length,
    sectionTitles: document.blocks.map((block) => block.title),
    warnings,
  };
}

function cleanLines(source: string) {
  const cleaned = source
    .replace(/\u00a0/g, " ")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => !/^\s*(?:page|sayfa)\s+\d+(?:\s*\/\s*\d+)?\s*$/iu.test(line));

  return cleaned.filter((line, index) => line || (index > 0 && cleaned[index - 1] !== ""));
}

function sectionForHeading(line: string) {
  const heading = normalizeText(line.replace(/[:|]+$/u, ""));
  return SECTION_BY_HEADING.get(heading);
}

function parseHeader(lines: string[], locale: Locale) {
  const email = lines.map((line) => line.match(EMAIL_PATTERN)?.[0]).find(Boolean) ?? "";
  const phone = lines.map((line) => line.match(PHONE_PATTERN)?.[0]?.trim()).find(Boolean) ?? "";
  const urls = [...new Set(lines.flatMap((line) => [...line.matchAll(URL_PATTERN)].map((match) => trimPunctuation(match[0]))))];
  const contactLines = new Set(lines.filter((line) => EMAIL_PATTERN.test(line) || PHONE_PATTERN.test(line) || Boolean(line.match(URL_PATTERN))));
  const identity = lines.filter((line) => !contactLines.has(line) && !isDocumentLabel(line));
  const name = identity.find(isLikelyName) ?? "";
  const afterName = name ? identity.slice(identity.indexOf(name) + 1) : identity;
  const headline = afterName.find((line) => line.length <= 90 && !/\d{3,}/.test(line)) ?? "";
  const location = afterName.find((line) => line !== headline && line.length <= 70 && !DATE_HINT.test(line)) ?? "";
  const tr = locale === "tr";
  const fields: ContactField[] = [];

  if (email) fields.push(contactField(tr ? "E-posta" : "Email", email));
  if (phone) fields.push(contactField(tr ? "Telefon" : "Phone", phone));
  if (location) fields.push(contactField(tr ? "Konum" : "Location", location));
  for (const url of urls) {
    const normalized = url.toLocaleLowerCase("en");
    const label = normalized.includes("linkedin") ? "LinkedIn" : normalized.includes("github") ? "GitHub" : tr ? "Web sitesi" : "Website";
    fields.push(contactField(label, url));
  }

  return { name, headline, fields };
}

function contactField(label: string, value: string): ContactField {
  return { id: uid(), label, value, href: "", linkMode: "auto", visible: true };
}

function isDocumentLabel(line: string) {
  return /^(?:cv|resume|résumé|özgeçmiş|curriculum vitae)$/iu.test(line.trim());
}

function isLikelyName(line: string) {
  const words = line.split(/\s+/).filter(Boolean);
  return words.length >= 2 && words.length <= 6 && line.length <= 70 && !/[\d@/:]/.test(line);
}

function createImportedBlock(section: SectionDefinition, body: string[], locale: Locale): ResumeBlock | null {
  const lines = body.filter((line, index) => line || (index > 0 && body[index - 1] !== ""));
  if (!lines.some(Boolean)) return null;
  const block = createBlock(section.kind, section.titles[locale]);

  if (section.kind === "text") {
    block.content = { kind: "text", text: lines.filter(Boolean).join("\n") };
  } else if (section.kind === "timeline") {
    const items = parseTimeline(lines, section.id);
    block.content = { kind: "timeline", items };
  } else if (section.kind === "tags") {
    block.content = { kind: "tags", groups: parseTagGroups(lines) };
  } else if (section.kind === "pairs") {
    block.content = { kind: "pairs", pairs: lines.filter(Boolean).map((line) => {
      const parts = splitDetailLine(line);
      return { id: uid(), name: parts[0] ?? "", detail: parts.slice(1).join(" · "), meta: "", url: "" };
    }) };
  } else if (section.kind === "bullets") {
    block.content = { kind: "bullets", bullets: lines.filter(Boolean).map((line) => ({ id: uid(), text: stripBullet(line) })) };
  }

  return block;
}

function parseTagGroups(lines: string[]) {
  const groups = lines.filter(Boolean).map((line) => {
    const colon = line.indexOf(":");
    const label = colon > 0 ? line.slice(0, colon).trim() : "";
    const values = (colon > 0 ? line.slice(colon + 1) : line)
      .split(/[,;|•·]/u)
      .map((value) => value.trim())
      .filter(Boolean);
    return { id: uid(), label, tags: values };
  }).filter((group) => group.tags.length > 0);
  return groups.length ? groups : [{ id: uid(), label: "", tags: [] }];
}

function parseTimeline(lines: string[], section: SectionId): TimelineItem[] {
  const entries = splitTimelineEntries(lines);
  return entries.map((entry) => {
    const values = entry.map(stripBullet).filter(Boolean);
    const dateIndex = values.findIndex((line) => DATE_HINT.test(line));
    const date = dateIndex >= 0 ? values[dateIndex] : "";
    const beforeDate = values.slice(0, dateIndex >= 0 ? dateIndex : Math.min(2, values.length));
    const afterDate = dateIndex >= 0 ? values.slice(dateIndex + 1) : values.slice(Math.min(2, values.length));
    const education = section === "education";
    const title = education ? beforeDate[1] ?? beforeDate[0] ?? "" : beforeDate[0] ?? "";
    const organization = education ? beforeDate[0] ?? "" : beforeDate[1] ?? "";
    const [startDate, endDate] = splitDateRange(date);
    return {
      ...createTimelineItem(),
      title,
      organization,
      startDate,
      endDate,
      highlights: [...beforeDate.slice(2), ...afterDate],
    };
  }).filter((item) => item.title || item.organization || item.highlights.length > 0);
}

function splitTimelineEntries(lines: string[]) {
  const paragraphs = splitParagraphs(lines);
  if (paragraphs.length > 1) return paragraphs;
  const flat = lines.filter(Boolean);
  const dateIndexes = flat.flatMap((line, index) => DATE_HINT.test(line) ? [index] : []);
  if (dateIndexes.length < 2) return [flat];

  return dateIndexes.map((dateIndex, index) => {
    const start = index === 0 ? 0 : Math.max(dateIndexes[index] - 2, dateIndexes[index - 1] + 1);
    const end = index === dateIndexes.length - 1 ? flat.length : Math.max(dateIndex + 1, dateIndexes[index + 1] - 2);
    return flat.slice(start, end);
  }).filter((entry) => entry.length > 0);
}

function splitParagraphs(lines: string[]) {
  const paragraphs: string[][] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (!line) {
      if (current.length) paragraphs.push(current);
      current = [];
    } else {
      current.push(line);
    }
  }
  if (current.length) paragraphs.push(current);
  return paragraphs;
}

function splitDateRange(value: string): [string, string] {
  if (!value) return ["", ""];
  const parts = value.split(/\s+(?:-|–|—|to|ile)\s+/iu).map((part) => part.trim()).filter(Boolean);
  return parts.length > 1 ? [parts[0], parts.slice(1).join(" ")] : [value, ""];
}

function splitDetailLine(line: string) {
  const clean = stripBullet(line);
  const parts = clean.split(/\s+(?:\||·|–|—)\s+|\t+/u).map((part) => part.trim()).filter(Boolean);
  return parts.length ? parts : [clean];
}

function stripBullet(line: string) {
  return line.replace(BULLET_PREFIX, "").trim();
}

function trimPunctuation(value: string) {
  return value.replace(/[),.;]+$/u, "");
}
