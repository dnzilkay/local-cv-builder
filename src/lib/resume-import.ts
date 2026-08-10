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

export type ResumeImportFieldIssue = {
  itemIndex: number;
  field: "title" | "organization" | "date";
};

export type ResumeImportAnalysis = {
  document: ResumeDocument;
  contactCount: number;
  lineCount: number;
  sectionTitles: string[];
  warnings: ResumeImportWarning[];
  review: {
    issueCount: number;
    byBlock: Record<string, ResumeImportFieldIssue[]>;
  };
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
  | "coursework"
  | "memberships"
  | "seminars"
  | "leadership"
  | "interests"
  | "references";

type SectionDefinition = {
  id: SectionId;
  kind: BlockKind;
  titles: Record<Locale, string>;
  aliases: string[];
};

const SECTIONS: SectionDefinition[] = [
  { id: "summary", kind: "text", titles: { tr: "Profesyonel Özet", en: "Professional Summary" }, aliases: ["özet", "özgeçmiş özeti", "profesyonel özet", "kariyer özeti", "kariyer hedefi", "profil", "hakkımda", "summary", "professional summary", "profile", "about me", "career objective", "objective"] },
  { id: "experience", kind: "timeline", titles: { tr: "Deneyim", en: "Experience" }, aliases: ["deneyim", "iş deneyimi", "iş / staj deneyimi", "iş/staj deneyimi", "staj deneyimi", "profesyonel deneyim", "çalışma geçmişi", "kariyer geçmişi", "experience", "intern experience", "work experience", "professional experience", "software experience", "software engineering experience", "information technology related employment", "employment history", "career history"] },
  { id: "education", kind: "timeline", titles: { tr: "Eğitim", en: "Education" }, aliases: ["eğitim", "eğitim durumu", "eğitim bilgileri", "eğitim ve öğretim", "öğrenim durumu", "akademik geçmiş", "education", "education and training", "academic background", "academic qualifications", "qualifications"] },
  { id: "projects", kind: "timeline", titles: { tr: "Projeler", en: "Projects" }, aliases: ["proje", "projeler", "proje deneyimi", "kişisel proje", "kişisel projeler", "seçilmiş projeler", "projects", "project", "project experience", "course projects", "personal project", "personal projects", "selected projects"] },
  { id: "skills", kind: "tags", titles: { tr: "Yetkinlikler", en: "Skills" }, aliases: ["yetkinlikler", "kişisel beceriler", "beceriler", "teknik yetkinlikler", "teknik yetenekler", "teknik beceriler", "iletişim becerileri", "organizasyonel/ yönetimsel beceriler", "organizasyonel / yönetimsel beceriler", "iş ile ilgili beceriler", "diğer beceriler", "dijital beceri", "dijital beceriler", "dijital becerisi", "bilgisayar bilgisi", "bilgisayar bilgileri", "teknolojiler", "skills", "skills summary", "technical skills", "technical summary", "digital skills", "computer skills", "computer knowledge", "core skills", "technologies", "competencies"] },
  { id: "certifications", kind: "pairs", titles: { tr: "Sertifikalar ve Eğitimler", en: "Certifications" }, aliases: ["sertifikalar", "sertifikalar ve eğitimler", "sertifikalar & eğitimler", "sertifikalar ve kurslar", "sertifikalar & kurslar", "kurslar ve sertifikalar", "eğitimler ve sertifikalar", "sertifika ve eğitimler", "katıldığı kurslar", "kurslar", "certifications", "certificates", "certifications and training", "certifications & training", "certifications and trainings", "certificates and training", "certificates & training", "certificates and trainings", "certifications and courses", "certifications & courses", "certificates and courses", "certificates & courses", "courses and certifications", "courses & certifications", "training and certifications", "training & certifications", "professional certifications", "licenses and certifications"] },
  { id: "languages", kind: "pairs", titles: { tr: "Diller", en: "Languages" }, aliases: ["diller", "bildiği diller", "yabancı diller", "yabancı dil bilgisi", "languages", "language skills"] },
  { id: "awards", kind: "pairs", titles: { tr: "Ödüller", en: "Awards" }, aliases: ["ödüller", "başarılar", "awards", "honors", "honours", "achievements"] },
  { id: "volunteering", kind: "timeline", titles: { tr: "Gönüllü Çalışmalar", en: "Volunteering" }, aliases: ["gönüllülük", "gönüllü çalışmalar", "sosyal sorumluluk", "volunteering", "volunteer experience", "community involvement"] },
  { id: "publications", kind: "pairs", titles: { tr: "Yayınlar", en: "Publications" }, aliases: ["yayınlar", "makaleler", "çevirdiği kitaplar & yayınlar", "çevirdiği kitaplar &yayınlar", "çevirdiği kitaplar ve yayınlar", "publications", "articles"] },
  { id: "coursework", kind: "tags", titles: { tr: "İlgili Dersler", en: "Relevant Coursework" }, aliases: ["ilgili dersler", "ilgili dersler ve projeler", "aldığı bazı mesleki dersler", "mesleki dersler", "relevant coursework", "related coursework", "coursework"] },
  { id: "memberships", kind: "pairs", titles: { tr: "Üyelikler", en: "Memberships / Affiliations" }, aliases: ["üyelikler", "üye olduğu kuruluşlar", "mesleki üyelikler", "memberships", "memberships/affiliations", "affiliations", "professional memberships"] },
  { id: "seminars", kind: "pairs", titles: { tr: "Seminerler", en: "Seminars" }, aliases: ["verdiği seminerler", "seminerler", "seminars", "presentations and seminars"] },
  { id: "leadership", kind: "timeline", titles: { tr: "Liderlik ve Etkinlikler", en: "Leadership & Activities" }, aliases: ["liderlik", "liderlik ve etkinlikler", "leadership", "leadership experience", "leadership & campus involvement", "activities and leadership"] },
  { id: "interests", kind: "bullets", titles: { tr: "İlgi Alanları", en: "Interests" }, aliases: ["ilgi alanları", "hobiler", "interests", "hobbies"] },
  { id: "references", kind: "pairs", titles: { tr: "Referanslar", en: "References" }, aliases: ["referanslar", "references"] },
];

const SECTION_BY_HEADING = new Map(
  SECTIONS.flatMap((section) => section.aliases.map((alias) => [normalizeText(alias), section] as const)),
);

const EMAIL_PATTERN = /[\w.+-]+@[\w.-]+\.[\p{L}]{2,}/iu;
const PHONE_PATTERN = /(?:(?:\+?\d)|(?:\(\d))[\d\s().\/-]{7,}\d/;
const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s]+|(?:linkedin|github)\.com\/[^\s]+/giu;
const YEAR_SOURCE = String.raw`(?:19|20)(?:\d{2}|xx)`;
const SHORT_YEAR_SOURCE = String.raw`\d{1,2}\/(?:${YEAR_SOURCE}|\d{2}|xx)`;
const MONTH_SOURCE = String.raw`(?:oca(?:k)?|şub(?:at)?|mar(?:t)?|nis(?:an)?|may(?:ıs)?|haz(?:iran)?|tem(?:muz)?|ağu(?:stos)?|eyl(?:ül)?|eki(?:m)?|kas(?:ım)?|ara(?:lık)?|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|spring|summer|fall|autumn|winter)`;
const DATE_POINT_SOURCE = String.raw`(?:\d{1,2}[./]\d{1,2}[./]${YEAR_SOURCE}|${SHORT_YEAR_SOURCE}|${MONTH_SOURCE}\s+${YEAR_SOURCE}|${YEAR_SOURCE})`;
const DATE_END_SOURCE = String.raw`(?:${DATE_POINT_SOURCE}|present|current|devam(?:\s+ediyor)?|hâlen|halen)`;
const DATE_RANGE_PATTERN = new RegExp(`(${DATE_POINT_SOURCE})(?:\\s*[-–—]\\s*(${DATE_END_SOURCE})?)?`, "iu");
const DATE_HINT = new RegExp(`${DATE_POINT_SOURCE}|present|current|devam|hâlen|halen`, "iu");
const BULLET_PREFIX = /^\s*(?:[•●▪◦‣⁃*–—-]|\d+[.)])\s*/u;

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
  const lines = expandInlineSectionHeadings(mergeSplitSectionHeadings(mergeColumnSectionHeadings(cleanLines(source))));
  if (!lines.some(Boolean)) {
    throw new Error(locale === "tr" ? "Aktarılacak metin boş." : "There is no text to import.");
  }

  const sectionStarts = lines.flatMap((line, index) => {
    const section = sectionForHeading(line);
    return section ? [{ index, section }] : [];
  });
  const firstSectionIndex = sectionStarts[0]?.index ?? lines.length;
  const headerLines = lines.slice(0, firstSectionIndex).filter(Boolean);
  const header = parseHeader(headerLines, locale, lines);
  const document = createBlankDocument(locale);

  document.header = {
    ...document.header,
    fullName: header.name,
    headline: header.headline,
    fields: header.fields,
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
    document.blocks = mergeImportedBlocks(blocks);
  }

  const warnings: ResumeImportWarning[] = ["review"];
  if (!header.name) warnings.unshift("name");
  if (header.fields.length === 0) warnings.unshift("contact");
  if (sectionStarts.length === 0) warnings.unshift("sections");
  const review = reviewResumeImportDocument(document);

  return {
    document,
    contactCount: header.fields.length,
    lineCount: lines.filter(Boolean).length,
    sectionTitles: document.blocks.map((block) => block.title),
    warnings,
    review,
  };
}

export function reviewResumeImportDocument(document: ResumeDocument): ResumeImportAnalysis["review"] {
  const { blocks, locale } = document;
  const experienceTitle = locale === "tr" ? "Deneyim" : "Experience";
  const educationTitle = locale === "tr" ? "Eğitim" : "Education";
  const byBlock: Record<string, ResumeImportFieldIssue[]> = {};

  for (const block of blocks) {
    if (block.content.kind !== "timeline") continue;
    const requiresOrganizationAndDate = block.title === experienceTitle || block.title === educationTitle;
    const issues = block.content.items.flatMap((item, itemIndex) => {
      const itemIssues: ResumeImportFieldIssue[] = [];
      if (!item.title.trim()) itemIssues.push({ itemIndex, field: "title" });
      if (requiresOrganizationAndDate && !item.organization.trim()) itemIssues.push({ itemIndex, field: "organization" });
      if (requiresOrganizationAndDate && !item.startDate.trim() && !item.endDate.trim()) itemIssues.push({ itemIndex, field: "date" });
      return itemIssues;
    });
    if (issues.length) byBlock[block.id] = issues;
  }

  return {
    issueCount: Object.values(byBlock).reduce((total, issues) => total + issues.length, 0),
    byBlock,
  };
}

function cleanLines(source: string) {
  const mapped = source
    .replace(/\u00a0/g, " ")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => splitCells(line)
      .map((cell) => repairSpacedHeading(cell.replace(/ +/g, " ").trim()))
      .filter(Boolean)
      .join("\t"));
  const pageMarker = (line: string) => /(?:^|\s)(?:page|sayfa)\s+\d+\s*\/\s*\d+(?:\s|$)/iu.test(line);
  const reversedName = (line: string) => /^[\p{L}.'-]+,\s*[\p{L}.'-]+$/u.test(line);
  const cleaned = mapped.filter((line, index) => !pageMarker(line) && !(reversedName(line) && pageMarker(mapped[index + 1] ?? "")));

  return cleaned.filter((line, index) => line || (index > 0 && cleaned[index - 1] !== ""));
}

function sectionForHeading(line: string) {
  if (splitCells(line).length !== 1) return undefined;
  const heading = normalizeText(line.replace(/[:|]+$/u, ""));
  return SECTION_BY_HEADING.get(heading);
}

function repairSpacedHeading(line: string) {
  const letters = [...line].filter((character) => /\p{L}/u.test(character));
  if (!letters.length) return line;
  const uppercase = letters.filter((character) => character === character.toLocaleUpperCase("tr")).length;
  if (uppercase / letters.length < 0.75) return line;

  let repaired = line;
  let previous = "";
  while (repaired !== previous) {
    previous = repaired;
    repaired = repaired.replace(/(^|[\s:|•-])([\p{Lu}ÇĞİÖŞÜ])\s+(?=[\p{Lu}ÇĞİÖŞÜ])/gu, "$1$2");
  }
  return repaired;
}

/** Başlık ve ilk içerik aynı PDF satırına düştüğünde ikisini tekrar ayırır. */
function expandInlineSectionHeadings(lines: string[]) {
  return lines.flatMap((line) => {
    if (!line || sectionForHeading(line)) return [line];
    const cells = splitCells(line);
    const headingIndex = cells.findIndex((cell) => Boolean(sectionForHeading(cell)));
    if (headingIndex >= 0) {
      const remaining = cells.filter((_, index) => index !== headingIndex).join("\t").trim();
      return remaining ? [cells[headingIndex], remaining] : [cells[headingIndex]];
    }
    for (const section of SECTIONS) {
      for (const alias of [...section.aliases].sort((left, right) => right.length - left.length)) {
        const pattern = new RegExp(`^(${escapeRegExp(alias).replace(/\\ /g, "\\s+")})(?:\\s+|:\\s*)(.+)$`, "iu");
        const match = line.match(pattern);
        if (!match || !isUppercaseHeading(match[1])) continue;
        return [alias, match[2].trim()];
      }
    }
    return [line];
  });
}

function isUppercaseHeading(value: string) {
  const letters = [...value].filter((character) => /\p{L}/u.test(character));
  return letters.length > 1 && letters.every((character) => character === character.toLocaleUpperCase("tr"));
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Sol sütunda iki satır olan başlığın arasına sağ sütun içeriği girdiği PDF'leri onarır. */
function mergeColumnSectionHeadings(lines: string[]) {
  const merged = [...lines];
  const compounds = [
    { heading: "project experience", first: "project", second: "experience" },
    { heading: "work experience", first: "work", second: "experience" },
    { heading: "computer skills", first: "computer", second: "skills" },
  ];

  for (let index = 0; index < merged.length; index += 1) {
    for (const compound of compounds) {
      const firstRemainder = uppercasePrefixRemainder(merged[index], compound.first);
      if (firstRemainder === null) continue;
      const secondIndex = merged.slice(index + 1, index + 6)
        .findIndex((line) => uppercasePrefixRemainder(line, compound.second) !== null);
      if (secondIndex < 0) continue;
      const targetIndex = index + 1 + secondIndex;
      const secondRemainder = uppercasePrefixRemainder(merged[targetIndex], compound.second) ?? "";
      merged[index] = compound.heading;
      merged[targetIndex] = secondRemainder;
      if (firstRemainder) {
        merged.splice(index + 1, 0, firstRemainder);
      }
      break;
    }
  }
  return merged;
}

function uppercasePrefixRemainder(line: string, prefix: string) {
  if (!line) return null;
  const normalized = normalizeText(line);
  const normalizedPrefix = normalizeText(prefix);
  if (normalized !== normalizedPrefix && !normalized.startsWith(`${normalizedPrefix} `)) return null;
  const rawPrefix = line.trim().split(/\s+/u)[0];
  if (!isUppercaseHeading(rawPrefix)) return null;
  return normalized === normalizedPrefix ? "" : removeNormalizedPrefix(line, normalizedPrefix);
}

/** PDF metin katmanının iki satıra böldüğü `WORK\nEXPERIENCE` gibi başlıkları birleştirir. */
function mergeSplitSectionHeadings(lines: string[]) {
  const merged: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const next = lines[index + 1];
    const third = lines[index + 2];
    if (line && next && third && sectionForHeading(`${line} ${next} ${third}`)) {
      merged.push(`${line} ${next} ${third}`);
      index += 2;
    } else if (line && next && sectionForHeading(`${line} ${next}`)) {
      merged.push(`${line} ${next}`);
      index += 1;
    } else {
      merged.push(line);
    }
  }
  return merged;
}

function parseHeader(lines: string[], locale: Locale, allLines = lines) {
  const headerCells = lines.flatMap(splitCells);
  const searchableCells = allLines.flatMap(splitCells);
  const email = searchableCells.map((line) => line.match(EMAIL_PATTERN)?.[0]).find(Boolean) ?? "";
  const phone = searchableCells.map(extractPhone).find(Boolean) ?? "";
  const urls = [...new Set(searchableCells.flatMap((line) => [...line.matchAll(URL_PATTERN)].map((match) => trimPunctuation(match[0]))))];
  const explicitName = lines.map(extractLabeledName).find(Boolean) ?? "";
  const contactLines = new Set(lines.filter((line) => EMAIL_PATTERN.test(line) || extractPhone(line) || Boolean(line.match(URL_PATTERN))));
  const identity = lines
    .map((line) => stripBullet(line))
    .filter((line) => !contactLines.has(line) && !isDocumentLabel(line) && !isPersonalMetadata(line) && !extractLabeledName(line));
  const name = explicitName || identity.find(isLikelyName) || "";
  const explicitLocation = allLines.map(extractLabeledLocation).find(Boolean) ?? "";
  const location = explicitLocation || headerCells.map(stripBullet).find(isLikelyLocation) || "";
  const explicitHeadline = extractStandaloneLabelValue(allLines, ["ünvan", "unvan", "title"]);
  const headline = explicitHeadline || identity.find((line) => line !== name && line !== location && isLikelyHeadline(line)) || "";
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

function extractStandaloneLabelValue(lines: string[], labels: string[]) {
  const index = lines.findIndex((line) => labels.map(normalizeText).includes(normalizeText(stripBullet(line))));
  if (index < 0) return "";
  const value = lines.slice(index + 1).map(stripBullet).find((line) => line && !sectionForHeading(line)) ?? "";
  return isLikelyHeadline(value) ? value : "";
}

function extractLabeledLocation(line: string) {
  const clean = stripBullet(line);
  const normalized = normalizeText(clean);
  const labels = ["adres", "address", "konum", "location"];
  const label = labels.find((candidate) => normalized.startsWith(`${normalizeText(candidate)} `));
  return label ? removeNormalizedPrefix(clean, normalizeText(label)) : "";
}

function extractPhone(line: string) {
  if (/\b(?:doğum|birth)\b/iu.test(line)) return "";
  const candidate = line.match(PHONE_PATTERN)?.[0]?.trim() ?? "";
  const digitCount = candidate.replace(/\D/g, "").length;
  return digitCount >= 10 ? candidate : "";
}

function extractLabeledName(line: string) {
  const clean = stripBullet(line);
  const normalized = normalizeText(clean);
  const labels = ["kişisel bilgiler", "personal information", "adı soyadı", "ad soyad", "isim soyadı", "full name", "name"];
  const label = labels.find((candidate) => normalized.startsWith(`${normalizeText(candidate)} `));
  if (!label) return "";
  return removeNormalizedPrefix(clean, normalizeText(label));
}

function isPersonalMetadata(line: string) {
  const normalized = normalizeText(line);
  return ["kişisel bilgiler", "personal information", "doğum", "birth date", "uyruk", "nationality", "medeni durum", "marital status"]
    .some((label) => normalized === normalizeText(label) || normalized.startsWith(`${normalizeText(label)} `));
}

function removeNormalizedPrefix(value: string, prefix: string) {
  for (let index = 1; index < value.length; index += 1) {
    if (normalizeText(value.slice(0, index)) !== prefix) continue;
    const remainder = value.slice(index).replace(/^\s*[:|–-]?\s*/u, "").trim();
    if (remainder) return remainder;
  }
  return "";
}

function isLikelyLocation(line: string) {
  if (EMAIL_PATTERN.test(line) || extractPhone(line) || DATE_HINT.test(line) || /\b(?:gpa|ort\.)\s*:/iu.test(line)) return false;
  if (looksLikeDegree(line) || looksLikeRole(line) || looksLikeOrganization(line)) return false;
  const words = line.split(/\s+/u).filter(Boolean);
  const shortCityRegion = words.length <= 4 && /,\s*(?:[A-Z]{2}|\p{Lu}[\p{L}.' -]+)$/u.test(line);
  return line.length <= 80 && (shortCityRegion || /\((?:türkiye|turkey|[A-Z]{2})\)/iu.test(line) || /\b(?:cad(?:desi)?|sok(?:ak)?|mah(?:allesi)?|city|şehir)\b/iu.test(line));
}

function isLikelyHeadline(line: string) {
  if (line.length > 90 || /\d{3,}|[@/:]/u.test(line) || isPersonalMetadata(line)) return false;
  if (isUppercaseHeading(line) && line.split(/\s+/).length <= 4) return false;
  return !/^(?:özgeçmiş|resume|curriculum vitae|ünvan|title)$/iu.test(line);
}

function contactField(label: string, value: string): ContactField {
  return { id: uid(), label, value, href: "", linkMode: "auto", visible: true };
}

function isDocumentLabel(line: string) {
  const normalized = normalizeText(stripBullet(line).replace(/\([^)]*\)/gu, ""));
  return ["cv", "resume", "résumé", "özgeçmiş", "curriculum vitae", "kişisel bilgiler", "personal information"]
    .map(normalizeText)
    .includes(normalized);
}

function isLikelyName(line: string) {
  const words = line.split(/\s+/).filter(Boolean);
  return words.length >= 2 && words.length <= 6 && line.length <= 70 && !/[\d@/:]/.test(line) && !isPersonalMetadata(line);
}

function createImportedBlock(section: SectionDefinition, body: string[], locale: Locale): ResumeBlock | null {
  const lines = body.filter((line, index) => line || (index > 0 && body[index - 1] !== ""));
  if (!lines.some(Boolean)) return null;
  const block = createBlock(section.kind, section.titles[locale]);
  block.content = parseImportedSection(section.id, lines);
  return block;
}

/** Her bölüm kendi alan anlamlarıyla ayrıştırılır; yalnızca ortak veri tipi karar vermek için kullanılmaz. */
function parseImportedSection(section: SectionId, lines: string[]): ResumeBlock["content"] {
  switch (section) {
    case "summary":
      return { kind: "text", text: lines.filter(Boolean).join("\n") };
    case "experience":
      return { kind: "timeline", items: parseTimeline(lines, "experience") };
    case "education":
      return { kind: "timeline", items: parseTimeline(lines, "education") };
    case "projects":
      return { kind: "timeline", items: parseTimeline(lines, "projects") };
    case "volunteering":
      return { kind: "timeline", items: parseTimeline(lines, "volunteering") };
    case "leadership":
      return { kind: "timeline", items: parseTimeline(lines, "leadership") };
    case "skills":
      return { kind: "tags", groups: parseTagGroups(lines) };
    case "coursework":
      return { kind: "tags", groups: parseTagGroups(lines) };
    case "certifications":
      return { kind: "pairs", pairs: parseCertificationPairs(lines) };
    case "languages":
      return { kind: "pairs", pairs: parseLanguagePairs(lines) };
    case "memberships":
      return { kind: "pairs", pairs: parseMembershipPairs(lines) };
    case "awards":
    case "publications":
    case "seminars":
    case "references":
      return { kind: "pairs", pairs: parsePairs(lines) };
    case "interests":
      return { kind: "bullets", bullets: lines.filter(Boolean).map((line) => ({ id: uid(), text: stripBullet(line) })) };
  }
}

function mergeImportedBlocks(blocks: ResumeBlock[]) {
  const merged: ResumeBlock[] = [];
  for (const block of blocks) {
    const existing = merged.find((candidate) => candidate.title === block.title && candidate.content.kind === block.content.kind);
    if (!existing) {
      merged.push(block);
      continue;
    }
    if (existing.content.kind === "timeline" && block.content.kind === "timeline") existing.content.items.push(...block.content.items);
    else if (existing.content.kind === "tags" && block.content.kind === "tags") existing.content.groups.push(...block.content.groups);
    else if (existing.content.kind === "pairs" && block.content.kind === "pairs") existing.content.pairs.push(...block.content.pairs);
    else if (existing.content.kind === "bullets" && block.content.kind === "bullets") existing.content.bullets.push(...block.content.bullets);
    else if (existing.content.kind === "text" && block.content.kind === "text") existing.content.text = [existing.content.text, block.content.text].filter(Boolean).join("\n");
    else if (existing.content.kind === "achievements" && block.content.kind === "achievements") existing.content.items.push(...block.content.items);
  }
  return merged;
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

function parsePairs(lines: string[]) {
  const bulletCount = lines.filter((line) => BULLET_PREFIX.test(line)).length;
  const normalizedLines = bulletCount >= 2 ? coalesceBulletRecords(lines) : lines.filter(Boolean);
  return normalizedLines.map((line) => {
    const parts = splitDetailLine(line);
    return { id: uid(), name: parts[0] ?? "", detail: parts.slice(1).join(" · "), meta: "", url: "" };
  });
}

/** Sertifika satırındaki tarih, adın veya kurumun içinde kalmak yerine sağ bilgi alanına ayrılır. */
function parseCertificationPairs(lines: string[]) {
  const bulletCount = lines.filter((line) => BULLET_PREFIX.test(line)).length;
  const normalizedLines = bulletCount >= 2 ? coalesceBulletRecords(lines) : lines.filter(Boolean);
  return normalizedLines.map((line) => {
    const clean = stripBullet(line);
    let meta = "";
    const parts = splitDetailLine(clean).flatMap((part) => {
      const date = extractDateRange(part);
      if (!date) return [part];
      meta ||= date.value;
      const withoutDate = removeDateRange(part, date);
      return withoutDate ? [withoutDate] : [];
    });
    return {
      id: uid(),
      name: parts[0] ?? "",
      detail: parts.slice(1).join(" · "),
      meta,
      url: "",
    };
  });
}

function coalesceBulletRecords(lines: string[]) {
  const records: string[] = [];
  for (const line of lines) {
    if (!line) continue;
    if (BULLET_PREFIX.test(line)) {
      const value = stripBullet(line);
      if (value) records.push(value);
    } else if (records.length) {
      records[records.length - 1] = `${records.at(-1)} ${line}`.replace(/\s+/g, " ").trim();
    } else {
      records.push(line);
    }
  }
  return records;
}

function parseMembershipPairs(lines: string[]) {
  if (lines.filter((line) => BULLET_PREFIX.test(line)).length >= 2) return parsePairs(lines);
  const paragraphs = splitParagraphs(lines).filter((paragraph) => paragraph.some(Boolean));
  if (paragraphs.length < 2) return parsePairs(lines);
  return paragraphs.map((paragraph) => {
    const first = splitCells(paragraph[0]).map(stripBullet).filter(Boolean);
    return {
      id: uid(),
      name: first[0] ?? "",
      detail: [...first.slice(1), ...paragraph.slice(1).map(stripBullet).filter(Boolean)].join(" · "),
      meta: "",
      url: "",
    };
  });
}

/** Dil tablolarını satır sayısı kadar kayıt yerine dil başına tek kayda indirger. */
function parseLanguagePairs(lines: string[]) {
  const rows = lines.filter(Boolean).map(splitCells).filter((cells) => cells.length > 0);
  const levelPattern = /^(?:[abc][12]|ana dil|native|temel|orta|ileri|beginner|intermediate|advanced)$/iu;
  const ignoredHeadings = new Set([
    "anlama", "konusma", "yazma", "yazili anlatim", "dinleme", "okuma", "karsilikli konusma", "sozlu anlatim",
    "reading", "writing", "speaking", "listening", "understanding",
  ]);
  const pairs: ReturnType<typeof parsePairs> = [];

  for (const cells of rows) {
    const clean = cells.map(stripBullet).filter(Boolean);
    if (clean.length < 2) continue;
    const levels = clean.slice(1).filter((value) => levelPattern.test(normalizeText(value)));
    if (!levels.length || ignoredHeadings.has(normalizeText(clean[0]))) continue;
    if (!/\p{L}/u.test(clean[0]) || DATE_HINT.test(clean[0])) continue;
    pairs.push({ id: uid(), name: clean[0], detail: [...new Set(levels)].join(" / "), meta: "", url: "" });
  }

  if (!pairs.length) {
    const headingIndex = rows.findIndex((cells) => cells.length >= 2 && cells.every((cell) => {
      const normalized = normalizeText(cell);
      return /\p{L}/u.test(cell) && !ignoredHeadings.has(normalized) && !levelPattern.test(normalized);
    }));
    if (headingIndex >= 0) {
      const languages = rows[headingIndex];
      const detailRows = rows.slice(headingIndex + 1).filter((cells) => cells.slice(1).some((cell) => levelPattern.test(normalizeText(cell))));
      languages.forEach((language, index) => {
        const levels = detailRows.map((cells) => cells[index + 1] ?? "").filter((value) => levelPattern.test(normalizeText(value)));
        if (levels.length) pairs.push({ id: uid(), name: language, detail: [...new Set(levels)].join(" / "), meta: "", url: "" });
      });
    }
  }

  return pairs.length ? pairs : parsePairs(lines);
}

function parseTimeline(lines: string[], section: SectionId): TimelineItem[] {
  if (section === "education") {
    const labeledEducation = parseLabeledEducation(lines);
    if (labeledEducation.length) return labeledEducation;
  }
  const tableItems = parseTimelineTable(lines);
  if (tableItems.length) return tableItems;
  const entries = splitTimelineEntries(lines, section);
  return entries.map((entry) => {
    let date = "";
    let explicitTitle = "";
    let explicitOrganization = "";
    const highlights: string[] = [];
    const candidates: string[] = [];
    const consumedCandidates = new Set<string>();
    let lastRole: TimelineLabelRole = "other";

    for (const originalLine of entry) {
      if (!originalLine) continue;
      const bullet = BULLET_PREFIX.test(originalLine);
      const clean = stripBullet(originalLine);
      const dateMatch = date || !isTimelineHeaderLine(originalLine) ? null : extractDateRange(clean);
      if (dateMatch) date = dateMatch.value;
      const withoutDate = dateMatch ? removeDateRange(clean, dateMatch) : clean;
      const labeled = parseTimelineLabel(withoutDate);
      const value = stripBullet(labeled.value.trim());
      if (!value) continue;
      const contentBullet = bullet && !(dateMatch && dateMatch.index === 0);
      if (labeled.role === "title") {
        explicitTitle = value;
        lastRole = "title";
      } else if (labeled.role === "organization") {
        explicitOrganization = value;
        lastRole = "organization";
      } else if (contentBullet || labeled.role === "highlight") {
        highlights.push(value);
        lastRole = "highlight";
      } else if (lastRole === "organization" && explicitOrganization && !DATE_HINT.test(value)) {
        explicitOrganization = `${explicitOrganization} ${value}`.replace(/\s+/g, " ").trim();
      } else if (lastRole === "highlight" && highlights.length && !DATE_HINT.test(value)) {
        highlights[highlights.length - 1] = `${highlights.at(-1)} ${value}`.replace(/\s+/g, " ").trim();
      } else {
        candidates.push(...splitCells(value).flatMap(splitInlineTimelineLine));
        lastRole = "other";
      }
    }

    const location = candidates.find(isLikelyLocation) ?? inferTimelineLocation(candidates, section, Boolean(explicitTitle || explicitOrganization));
    const details = candidates.filter((value) => value !== location && !/^(?:gpa|ort\.)\s*:/iu.test(value));
    const education = section === "education";
    let title = explicitTitle;
    let organization = explicitOrganization;

    if (section === "projects") {
      const inline = details[0] ? splitExperienceLine(details[0]) : null;
      title ||= inline?.title ?? details[0] ?? "";
      organization ||= inline?.organization ?? "";
      if (details[0]) consumedCandidates.add(details[0]);
    } else if (education) {
      title ||= details.find(looksLikeDegree) ?? details[0] ?? "";
      organization ||= details.find((value) => value !== title && looksLikeSchool(value)) ?? details.find((value) => value !== title) ?? "";
      if (!organization && title.includes(",")) {
        const inline = splitEducationLine(title);
        title = inline.title;
        organization = inline.organization;
      }
    } else {
      const inline = details[0] ? splitExperienceLine(details[0]) : null;
      if (inline) {
        title ||= inline.title;
        organization ||= inline.organization;
        consumedCandidates.add(details[0]);
      } else {
        const roleIndex = details.findIndex(looksLikeRole);
        if (roleIndex > 0) {
          title ||= details[roleIndex];
          organization ||= details[0];
        } else {
          title ||= details[0] ?? "";
          organization ||= details.find((value) => value !== title) ?? "";
        }
      }
    }

    const unused = details.filter((value) => value !== title && value !== organization && !consumedCandidates.has(value));
    const [startDate, endDate] = splitDateRange(date);
    return {
      ...createTimelineItem(),
      title,
      organization,
      location,
      startDate,
      endDate,
      highlights: [...unused, ...highlights],
    };
  }).filter((item) => item.title || item.organization || item.highlights.length > 0);
}

function parseLabeledEducation(lines: string[]): TimelineItem[] {
  const items = lines.flatMap((line) => {
    const cells = splitCells(line).map(stripBullet).filter(Boolean);
    if (cells.length < 2) return [];
    const label = normalizeText(cells[0]);
    if (!["lise", "universite", "üniversite"].map(normalizeText).includes(label)) return [];
    const value = cells.slice(1).join(" ").replace(/^:\s*/u, "").trim();
    if (label === "lise") {
      return [{ ...createTimelineItem(), title: "Lise", organization: value }];
    }
    const date = extractDateRange(value);
    const organization = value.split(/\s+-\s+(?:ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)\s*\//iu)[0].trim();
    return [{
      ...createTimelineItem(),
      title: /\blisans\b/iu.test(value) ? "Lisans" : "Üniversite",
      organization,
      startDate: date?.start ?? "",
    }];
  });
  return items.length >= 2 ? items : [];
}

/** Tarih / ünvan / şirket / şehir sütunlarına sahip tabloları doğrudan satır bazında okur. */
function parseTimelineTable(lines: string[]): TimelineItem[] {
  const headerIndex = lines.findIndex((line) => {
    const cells = splitCells(line).map(normalizeText);
    return cells.length >= 3
      && cells.some((cell) => ["tarihler", "tarih", "dates"].includes(cell))
      && cells.some((cell) => ["unvan", "ünvan", "pozisyon", "title", "role"].map(normalizeText).includes(cell));
  });
  if (headerIndex < 0) return [];

  const items = lines.slice(headerIndex + 1).flatMap((line) => {
    const cells = splitCells(line).map(stripBullet).filter(Boolean);
    const date = cells[0] ? extractDateRange(cells[0]) : null;
    if (!date || date.index !== 0 || cells.length < 2) return [];
    const firstRemainder = removeDateRange(cells[0], date);
    const trailing = firstRemainder ? cells.slice(1) : cells.slice(2);
    let title = firstRemainder || cells[1] || "";
    let organization = trailing[0] ?? "";
    let location = trailing.slice(1).join(" · ");
    if (firstRemainder && cells.length === 2) {
      const merged = splitMergedRoleOrganization(firstRemainder);
      if (merged) {
        title = merged.title;
        organization = merged.organization;
        location = cells[1];
      }
    }
    const [startDate, endDate] = splitDateRange(date.value);
    return [{
      ...createTimelineItem(),
      title,
      organization,
      location,
      startDate,
      endDate,
      highlights: [],
    }];
  });
  return items.length >= 2 ? items : [];
}

function splitMergedRoleOrganization(value: string) {
  const roleEnding = /^(.*?\b(?:müdür yardımcısı|mudur yardimcisi|planlama md\.|dokümantasyon md\.|dokumantasyon md\.|şefi|sefi|mimarı|mimari|koordinatörü|koordinatoru|görevlisi|gorevlisi|müdürü|muduru|uzman|mimar|engineer|developer|intern|manager|coordinator|analyst))\s+(.+)$/iu;
  const match = value.match(roleEnding);
  if (!match || !looksLikeOrganization(match[2])) return null;
  return { title: match[1].trim(), organization: match[2].trim() };
}

type TimelineLabelRole = "title" | "organization" | "highlight" | "other";

function parseTimelineLabel(line: string): { role: TimelineLabelRole; value: string } {
  const labels: Array<{ role: TimelineLabelRole; values: string[] }> = [
    { role: "organization", values: ["işverenin adı", "işveren", "şirket", "kurum", "employer", "company", "organization"] },
    { role: "title", values: ["çalışılan pozisyon", "pozisyon", "görev unvanı", "ünvan", "position", "job title", "title"] },
    { role: "highlight", values: ["alınan asli görevler ve sorumluluklar", "alınan bireysel görevler ve sorumluluklar", "alınan görevler ve sorumluluklar", "alınan asli görevler ve", "alınan bireysel görevler ve", "alınan görevler ve", "görevler ve sorumluluklar", "sorumluluklar", "responsibilities", "duties"] },
    { role: "other", values: ["tarihler", "tarih", "dates", "date"] },
  ];
  const normalized = normalizeText(line);
  for (const group of labels) {
    const label = group.values.find((value) => normalized === normalizeText(value) || normalized.startsWith(`${normalizeText(value)} `));
    if (!label) continue;
    return { role: group.role, value: removeNormalizedPrefix(line, normalizeText(label)) };
  }
  return { role: "other", value: line };
}

function looksLikeDegree(value: string) {
  const normalized = normalizeText(value);
  return /\b(?:lisans|yuksek lisans|doktora|on lisans|lise|lisesi|orta okulu|ilkokul|egitimi|gymnasium|grundschule|bachelor|master|ph\.?d|doctor|degree|diploma|training)\b/i.test(normalized)
    || /(?:^|\s)[bm]\.?s(?:c)?\.?(?=\s|$)/i.test(normalized);
}

function looksLikeSchool(value: string) {
  return /\b(?:universite|universitesi|university|college|school|enstitu|institute|akademi|academy|lise|lisesi|orta okulu|ilkokul|ilkokulu|gymnasium|grundschule)\b/i.test(normalizeText(value));
}

function looksLikeOrganization(value: string) {
  return looksLikeSchool(value) || /\b(?:company|inc\.?|corp\.?|ltd\.?|llc|labs?|studio|center|centre|vakfi|dernegi|association|agency|systems?|solutions?|ins|insaat|konsorsiyum|ortak girisimi|a\.?s\.?)\b/i.test(normalizeText(value));
}

function looksLikeRole(value: string) {
  return /\b(?:muhendis|gelistirici|koordinator|mudur|uzman|mimar|okutman|ogretim gorevlisi|stajyer|engineer|developer|intern|manager|coordinator|analyst|designer|researcher|webmaster|tutor|president|director)\b/i.test(normalizeText(value));
}

/**
 * Tek kelimelik şehirler genel metinde güvenle tanınamaz. Zaman çizelgesinde
 * başlık ve kurumdan sonra gelen son kısa alan ise konum için güvenli bir adaydır.
 */
function inferTimelineLocation(candidates: string[], section: SectionId, hasExplicitIdentity: boolean) {
  if (!["experience", "education", "volunteering", "leadership"].includes(section)) return "";
  if (candidates.length < (hasExplicitIdentity ? 1 : 3)) return "";
  const candidate = candidates.at(-1)?.trim() ?? "";
  if (!candidate || candidate.length > 60 || candidate.split(/\s+/u).length > 4) return "";
  if (EMAIL_PATTERN.test(candidate) || /(?:https?:\/\/|www\.|(?:linkedin|github)\.com\/)/iu.test(candidate) || DATE_HINT.test(candidate)) return "";
  if (looksLikeDegree(candidate) || looksLikeRole(candidate) || looksLikeOrganization(candidate)) return "";
  if (/[.!?;:]/u.test(candidate)) return "";
  return candidate;
}

function splitExperienceLine(value: string) {
  const pipeParts = value.split(/\s+(?:\||·)\s+/u).map((part) => part.trim()).filter(Boolean);
  if (pipeParts.length >= 2) return { title: pipeParts[0], organization: pipeParts.slice(1).join(" · ") };
  const commaParts = value.split(/,\s*/u).map((part) => part.trim()).filter(Boolean);
  if (commaParts.length >= 3 && looksLikeRole(commaParts[0])) {
    return { title: commaParts[0], organization: commaParts.slice(1).join(", ") };
  }
  return null;
}

function splitEducationLine(value: string) {
  const parts = value.split(/,\s*/u).map((part) => part.trim()).filter(Boolean);
  const schoolIndex = parts.findIndex(looksLikeSchool);
  if (schoolIndex <= 0) return { title: value, organization: "" };
  return { title: parts.slice(0, schoolIndex).join(", "), organization: parts.slice(schoolIndex).join(", ") };
}

/** `Role | Company | Jan 2021 – Present` biçimini normal üç alana açar. */
function splitInlineTimelineLine(line: string) {
  if (!DATE_HINT.test(line) || !/\s(?:\||·)\s/u.test(line)) return [line];
  return line.split(/\s+(?:\||·)\s+/u).map((part) => part.trim()).filter(Boolean);
}

function splitTimelineEntries(lines: string[], section: SectionId) {
  const labeledDateIndexes = lines.flatMap((line, index) => isLabeledTimelineDate(line) ? [index] : []);
  if (labeledDateIndexes.length) {
    return labeledDateIndexes.map((start, index) => lines.slice(start, labeledDateIndexes[index + 1] ?? lines.length));
  }

  if (section === "projects") {
    const projectStarts = lines.flatMap((line, index) => {
      if (BULLET_PREFIX.test(line) || !isTimelineHeaderLine(line)) return [];
      const match = extractDateRange(stripBullet(line));
      const remainder = match ? removeDateRange(stripBullet(line), match) : "";
      return remainder ? [index] : [];
    });
    if (projectStarts.length > 1) {
      return projectStarts.map((start, index) => lines.slice(start, projectStarts[index + 1] ?? lines.length));
    }
    const paragraphs = splitParagraphs(lines).filter((entry) => entry.length > 0);
    if (paragraphs.length > 1) return paragraphs;
  }

  const dateIndexes = lines.flatMap((line, index) => isTimelineHeaderLine(line) ? [index] : []);
  if (!dateIndexes.length) return splitParagraphs(lines).filter((entry) => entry.length > 0);

  const starts = dateIndexes.map((dateIndex) => {
    let start = dateIndex;
    while (start > 0 && lines[start - 1] && !BULLET_PREFIX.test(lines[start - 1]) && !isTimelineHeaderLine(lines[start - 1]) && dateIndex - start < 4) {
      start -= 1;
    }
    return start;
  }).filter((start, index, all) => index === 0 || start > all[index - 1]);

  return starts.map((start, index) => lines.slice(start, starts[index + 1] ?? lines.length))
    .map((entry) => entry.filter((line, index, all) => line || (index > 0 && all[index - 1] !== "")))
    .filter((entry) => entry.some(Boolean));
}

function isLabeledTimelineDate(line: string) {
  const cells = splitCells(line);
  if (cells.length < 2) return false;
  const label = normalizeText(stripBullet(cells[0]));
  if (!["tarihler", "tarih", "dates", "date"].includes(label)) return false;
  const match = extractDateRange(cells.slice(1).join(" "));
  return Boolean(match && match.index === 0);
}

function isTimelineHeaderLine(line: string) {
  if (!line) return false;
  const clean = stripBullet(line);
  const match = extractDateRange(clean);
  if (!match) return false;
  if (BULLET_PREFIX.test(line) && match.index > 0) return false;
  return match.index === 0 || match.index + match.value.length >= clean.length - 2;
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
  const match = extractDateRange(value);
  if (!match) return [value, ""];
  return [match.start, match.end];
}

function extractDateRange(value: string) {
  const match = value.match(DATE_RANGE_PATTERN);
  if (!match || match.index === undefined) return null;
  return { value: match[0].trim(), start: match[1]?.trim() ?? "", end: match[2]?.trim() ?? "", index: match.index };
}

function removeDateRange(value: string, match: NonNullable<ReturnType<typeof extractDateRange>>) {
  return `${value.slice(0, match.index)} ${value.slice(match.index + match.value.length)}`
    .replace(/^\s*(?:\||·|[-–—])\s*|\s*(?:\||·|[-–—])\s*$/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitDetailLine(line: string) {
  const clean = stripBullet(line);
  const parts = clean.split(/\s+(?:\||·|–|—)\s+|\t+/u).map((part) => part.trim()).filter(Boolean);
  return parts.length ? parts : [clean];
}

function splitCells(line: string) {
  return line.split(/\t+/u).map((cell) => cell.trim()).filter(Boolean);
}

function stripBullet(line: string) {
  return line.replace(BULLET_PREFIX, "").trim();
}

function trimPunctuation(value: string) {
  return value.replace(/[),.;]+$/u, "");
}
