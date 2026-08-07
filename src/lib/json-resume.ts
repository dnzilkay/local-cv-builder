import { z } from "zod";
import { normalizeText } from "@/lib/ats";
import { createBlock, uid } from "@/lib/blocks";
import { resolveContactHref } from "@/lib/contact";
import { createBlankDocument } from "@/lib/defaults";
import { slugifyFilename } from "@/lib/filename";
import { SAFE_TEXT_MAX_LENGTH, SHORT_TEXT_MAX_LENGTH } from "@/lib/limits";
import { migrateDocument } from "@/lib/migrate";
import { PHOTO_MAX_BYTES } from "@/lib/resume-schema";
import { hasPortrait, type Locale, type ResumeBlock, type ResumeDocument, type TimelineItem } from "@/types/resume";

const JSON_RESUME_SCHEMA = "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json";
const EXTENSION_KEY = "x-local-cv-builder";
const EXTENSION_VERSION = 1;
const ISO_DATE = /^[12]\d{3}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)?$/;
export const MAX_JSON_RESUME_BYTES = 50 * 1024 * 1024;

const shortText = z.string().max(SHORT_TEXT_MAX_LENGTH);
const safeText = z.string().max(SAFE_TEXT_MAX_LENGTH);
const dateText = shortText;
const highlights = z.array(safeText).max(40).optional();
const dated = { startDate: dateText.optional(), endDate: dateText.optional() };

const timelineSchema = z.object({
  name: shortText.optional(), organization: shortText.optional(), institution: shortText.optional(),
  position: shortText.optional(), area: shortText.optional(), studyType: shortText.optional(),
  location: shortText.optional(), entity: shortText.optional(), url: shortText.optional(),
  description: safeText.optional(), summary: safeText.optional(), score: shortText.optional(),
  courses: z.array(safeText).max(40).optional(), highlights, ...dated,
}).passthrough();

const pairSchema = z.object({
  name: shortText.optional(), title: shortText.optional(), language: shortText.optional(),
  issuer: shortText.optional(), awarder: shortText.optional(), publisher: shortText.optional(),
  reference: safeText.optional(), summary: safeText.optional(), fluency: shortText.optional(),
  date: dateText.optional(), releaseDate: dateText.optional(), url: shortText.optional(),
}).passthrough();

const jsonResumeSchema = z.object({
  $schema: z.string().max(1_000).optional(),
  basics: z.object({
    name: shortText.optional(), label: shortText.optional(), image: z.string().max(PHOTO_MAX_BYTES).optional(),
    email: shortText.optional(), phone: shortText.optional(), url: shortText.optional(), summary: safeText.optional(),
    location: z.object({
      address: shortText.optional(), postalCode: shortText.optional(), city: shortText.optional(),
      countryCode: shortText.optional(), region: shortText.optional(),
    }).passthrough().optional(),
    profiles: z.array(z.object({
      network: shortText.optional(), username: shortText.optional(), url: shortText.optional(),
    }).passthrough()).max(20).optional(),
  }).passthrough().optional(),
  work: z.array(timelineSchema).max(60).optional(),
  volunteer: z.array(timelineSchema).max(60).optional(),
  education: z.array(timelineSchema).max(60).optional(),
  projects: z.array(timelineSchema.extend({
    keywords: z.array(shortText).max(120).optional(), roles: z.array(shortText).max(40).optional(), type: shortText.optional(),
  })).max(60).optional(),
  awards: z.array(pairSchema).max(80).optional(),
  certificates: z.array(pairSchema).max(80).optional(),
  publications: z.array(pairSchema).max(80).optional(),
  references: z.array(pairSchema).max(80).optional(),
  skills: z.array(z.object({
    name: shortText.optional(), level: shortText.optional(), keywords: z.array(shortText).max(120).optional(),
  }).passthrough()).max(40).optional(),
  languages: z.array(pairSchema).max(80).optional(),
  interests: z.array(z.object({
    name: shortText.optional(), keywords: z.array(shortText).max(120).optional(),
  }).passthrough()).max(40).optional(),
  meta: z.object({ version: shortText.optional(), lastModified: shortText.optional() }).passthrough().optional(),
  [EXTENSION_KEY]: z.object({ version: z.literal(EXTENSION_VERSION), document: z.unknown() }).passthrough().optional(),
}).passthrough();

type JsonResume = z.infer<typeof jsonResumeSchema>;
type TimelineInput = z.infer<typeof timelineSchema>;

/** Yerel belgeyi resmî JSON Resume alanlarına ve kayıpsız Local CV uzantısına dönüştürür. */
export function exportJsonResume(document: ResumeDocument) {
  const standard = toJsonResume(document);
  const bytes = new TextEncoder().encode(JSON.stringify(standard, null, 2));
  if (bytes.byteLength > MAX_JSON_RESUME_BYTES) throw new Error("JSON Resume dosyası 50 MB sınırını aşıyor.");
  return bytes;
}

/** JSON Resume verisini doğrular; kendi uzantımız varsa kayıpsız, yoksa standart alan eşlemesiyle içe alır. */
export function importJsonResume(bytes: Uint8Array, locale: Locale): ResumeDocument {
  if (bytes.byteLength === 0) throw new Error("JSON Resume dosyası boş.");
  if (bytes.byteLength > MAX_JSON_RESUME_BYTES) throw new Error("JSON Resume dosyası 50 MB sınırını aşıyor.");

  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error("Dosya geçerli JSON değil.");
  }
  const parsed = jsonResumeSchema.safeParse(input);
  if (!parsed.success) throw new Error("Dosya geçerli bir JSON Resume belgesi değil.");

  const extension = parsed.data[EXTENSION_KEY];
  const extendedDocument = extension ? migrateDocument(extension.document) : null;
  if (extendedDocument) return freshDocument(extendedDocument);
  if (!hasStandardContent(parsed.data)) throw new Error("JSON Resume içinde içe aktarılabilir CV bilgisi bulunamadı.");
  return fromJsonResume(parsed.data, locale);
}

export function createJsonResumeFilename(title: string) {
  return `${slugifyFilename(title) || "resume"}.resume.json`;
}

/**
 * Bir AI aracından yapıştırılan yanıttan JSON gövdesini ayıklar. Modeller çıktının
 * başına açıklama, çevresine ```` ```json ```` çiti ya da sonuna bir cümle
 * eklemeye eğilimlidir; bunlar `importJsonResume`'un JSON ayrıştırıcısını düşürür.
 * Önce kod çitini, o yoksa ilk `{` ile son `}` arasını alır — kalanı olduğu gibi
 * bırakırız ki hata mesajı yine de anlamlı olsun.
 */
export function extractJsonObject(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : trimmed).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return body;
  return body.slice(start, end + 1);
}

/**
 * Yapıştırılan metinden (dosya değil) JSON Resume içe aktarır. AI ile içe aktarma
 * akışı bunu kullanır: model çıktısı temizlenir ve mevcut `importJsonResume`'a
 * verilir; böylece doğrulama, alan eşlemesi ve limitler tek yerde kalır.
 */
export function importJsonResumeText(text: string, locale: Locale): ResumeDocument {
  if (!text.trim()) throw new Error("Yapıştırılan metin boş.");
  const json = extractJsonObject(text);
  return importJsonResume(new TextEncoder().encode(json), locale);
}

function toJsonResume(document: ResumeDocument) {
  const visibleBlocks = document.blocks.filter((block) => block.visible);
  const basics = exportBasics(document, visibleBlocks);
  const result: Record<string, unknown> = {
    $schema: JSON_RESUME_SCHEMA,
    basics,
    meta: { version: "v1.0.0", lastModified: document.updatedAt },
    [EXTENSION_KEY]: { version: EXTENSION_VERSION, document },
  };

  for (const block of visibleBlocks) {
    const section = classifySection(block.title);
    if (section === "summary" || !section) continue;
    const exported = exportBlock(block, section);
    if (!exported.length) continue;
    result[section] = [...((result[section] as unknown[] | undefined) ?? []), ...exported];
  }
  return result;
}

function exportBasics(document: ResumeDocument, blocks: ResumeBlock[]) {
  const fields = document.header.fields.filter((field) => field.visible && field.value.trim());
  const email = fields.find((field) => field.value.includes("@"));
  const phone = fields.find((field) => /\d{6,}/.test(field.value.replace(/\D/g, "")));
  const location = fields.find((field) => ["konum", "location", "adres", "address"].includes(normalizeText(field.label)));
  const website = fields.find((field) => ["website", "web sitesi", "portfolio", "portfolyo"].includes(normalizeText(field.label)));
  const used = new Set([email?.id, phone?.id, location?.id, website?.id].filter(Boolean));
  const profiles = fields.flatMap((field) => {
    if (used.has(field.id)) return [];
    const url = exportUrl(resolveContactHref(field));
    return url ? [{ network: field.label, username: field.value, url }] : [];
  });
  const summary = blocks.find((block) => classifySection(block.title) === "summary" && block.content.kind === "text");
  return cleanObject({
    name: document.header.fullName,
    label: document.header.headline || document.targetRole,
    image: hasPortrait(document.header.photo) ? document.header.photo.dataUrl : undefined,
    email: email?.value,
    phone: phone?.value,
    url: website ? exportUrl(resolveContactHref(website)) : undefined,
    summary: summary?.content.kind === "text" ? summary.content.text : undefined,
    location: location ? { address: location.value } : undefined,
    profiles: profiles.length ? profiles : undefined,
  });
}

function exportBlock(block: ResumeBlock, section: SectionName): unknown[] {
  if (block.content.kind === "timeline") {
    if (section === "work") return block.content.items.map(exportWork);
    if (section === "volunteer") return block.content.items.map(exportVolunteer);
    if (section === "education") return block.content.items.map(exportEducation);
    if (section === "projects") return block.content.items.map(exportProject);
  }
  if (block.content.kind === "tags") {
    if (section === "skills") return block.content.groups.map((group) => ({ name: group.label, keywords: group.tags }));
    if (section === "interests") return block.content.groups.map((group) => ({ name: group.label, keywords: group.tags }));
  }
  if (block.content.kind === "pairs") {
    if (section === "languages") return block.content.pairs.map((pair) => cleanObject({ language: pair.name, fluency: pair.detail || pair.meta }));
    if (section === "certificates") return block.content.pairs.map((pair) => cleanObject({ name: pair.name, issuer: pair.detail, ...singleDate(pair.meta, "date"), url: exportUrl(pair.url) }));
    if (section === "awards") return block.content.pairs.map((pair) => cleanObject({ title: pair.name, awarder: pair.detail, ...singleDate(pair.meta, "date") }));
    if (section === "publications") return block.content.pairs.map((pair) => cleanObject({ name: pair.name, publisher: pair.detail, ...singleDate(pair.meta, "releaseDate"), url: exportUrl(pair.url) }));
    if (section === "references") return block.content.pairs.map((pair) => cleanObject({ name: pair.name, reference: pair.detail }));
  }
  if (block.content.kind === "bullets" && section === "interests") {
    return block.content.bullets.filter((bullet) => bullet.text.trim()).map((bullet) => ({ name: bullet.text, keywords: [] }));
  }
  return [];
}

function exportWork(item: TimelineItem) {
  return cleanObject({ name: item.organization, location: item.location, position: item.title, url: exportUrl(item.url), summary: item.description, highlights: nonEmpty(item.highlights), ...dateRange(item) });
}

function exportVolunteer(item: TimelineItem) {
  return cleanObject({ organization: item.organization, position: item.title, url: exportUrl(item.url), summary: item.description, highlights: nonEmpty(item.highlights), ...dateRange(item) });
}

function exportEducation(item: TimelineItem) {
  return cleanObject({ institution: item.organization, area: item.title, url: exportUrl(item.url), courses: nonEmpty(item.highlights), ...dateRange(item) });
}

function exportProject(item: TimelineItem) {
  return cleanObject({ name: item.title, entity: item.organization, description: item.description, highlights: nonEmpty(item.highlights), url: exportUrl(item.url), ...dateRange(item) });
}

function fromJsonResume(resume: JsonResume, locale: Locale) {
  const document = createBlankDocument(locale);
  const basics = resume.basics;
  const timestamp = new Date().toISOString();
  const fields = importContactFields(resume, locale);
  const blocks: ResumeBlock[] = [];

  if (basics?.summary) {
    const summary = createBlock("text", locale === "tr" ? "Profesyonel Özet" : "Professional Summary");
    summary.content = { kind: "text", text: basics.summary };
    blocks.push(summary);
  }
  pushTimeline(blocks, resume.work, locale === "tr" ? "Deneyim" : "Experience", importWork);
  pushTimeline(blocks, resume.volunteer, locale === "tr" ? "Gönüllü Çalışmalar" : "Volunteering", importVolunteer);
  pushTimeline(blocks, resume.education, locale === "tr" ? "Eğitim" : "Education", (item) => importEducation(item, locale));
  pushTimeline(blocks, resume.projects, locale === "tr" ? "Projeler" : "Projects", importProject);
  pushTagBlock(blocks, resume.skills?.map((skill) => ({ label: [skill.name, skill.level].filter(Boolean).join(" · "), tags: skill.keywords ?? [] })), locale === "tr" ? "Yetkinlikler" : "Skills");
  pushPairBlock(blocks, resume.languages?.map((item) => ({ name: item.language ?? "", detail: item.fluency ?? "", meta: "", url: "" })), locale === "tr" ? "Diller" : "Languages");
  pushPairBlock(blocks, resume.certificates?.map((item) => ({ name: item.name ?? "", detail: item.issuer ?? "", meta: importedDate(item, "date"), url: item.url ?? "" })), locale === "tr" ? "Sertifikalar" : "Certificates");
  pushPairBlock(blocks, resume.awards?.map((item) => ({ name: item.title ?? "", detail: [item.awarder, item.summary].filter(Boolean).join(" — "), meta: importedDate(item, "date"), url: "" })), locale === "tr" ? "Ödüller" : "Awards");
  pushPairBlock(blocks, resume.publications?.map((item) => ({ name: item.name ?? "", detail: [item.publisher, item.summary].filter(Boolean).join(" — "), meta: importedDate(item, "releaseDate"), url: item.url ?? "" })), locale === "tr" ? "Yayınlar" : "Publications");
  pushPairBlock(blocks, resume.references?.map((item) => ({ name: item.name ?? "", detail: item.reference ?? "", meta: "", url: "" })), locale === "tr" ? "Referanslar" : "References");
  pushTagBlock(blocks, resume.interests?.map((item) => ({ label: item.name ?? "", tags: item.keywords ?? [] })), locale === "tr" ? "İlgi Alanları" : "Interests");

  const label = basics?.label?.trim() ?? "";
  const name = basics?.name?.trim() ?? "";
  return {
    ...document,
    id: uid(),
    title: label ? `${label} ${locale === "tr" ? "CV" : "Resume"}` : name ? `${name} ${locale === "tr" ? "CV" : "Resume"}` : document.title,
    targetRole: label,
    createdAt: timestamp,
    updatedAt: timestamp,
    header: {
      ...document.header,
      fullName: name,
      headline: label,
      fields,
      photo: importPhoto(basics?.image),
    },
    blocks,
  };
}

function importContactFields(resume: JsonResume, locale: Locale) {
  const basics = resume.basics;
  const location = basics?.location;
  const locationValue = location ? [location.address, location.postalCode, location.city, location.region, location.countryCode].filter(Boolean).join(", ") : "";
  return [
    basics?.email ? { label: locale === "tr" ? "E-posta" : "Email", value: basics.email, href: `mailto:${basics.email}` } : null,
    basics?.phone ? { label: locale === "tr" ? "Telefon" : "Phone", value: basics.phone, href: "" } : null,
    locationValue ? { label: locale === "tr" ? "Konum" : "Location", value: locationValue, href: "" } : null,
    basics?.url ? { label: "Website", value: basics.url, href: basics.url } : null,
    ...(basics?.profiles ?? []).map((profile) => ({ label: profile.network || "Profile", value: profile.username || profile.url || "", href: profile.url || "" })),
  ].filter((field): field is { label: string; value: string; href: string } => Boolean(field))
    .map((field) => ({ id: uid(), ...field, linkMode: "auto" as const, visible: true }));
}

function importPhoto(image?: string) {
  if (!image || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) return null;
  return { dataUrl: image, shape: "rounded" as const, size: 28, position: "right" as const };
}

function pushTimeline(blocks: ResumeBlock[], items: TimelineInput[] | undefined, title: string, convert: (item: TimelineInput) => TimelineItem) {
  if (!items?.length) return;
  const block = createBlock("timeline", title);
  block.content = { kind: "timeline", items: items.map(convert) };
  blocks.push(block);
}

function pushTagBlock(blocks: ResumeBlock[], groups: Array<{ label: string; tags: string[] }> | undefined, title: string) {
  if (!groups?.length) return;
  const block = createBlock("tags", title);
  block.content = { kind: "tags", groups: groups.map((group) => ({ id: uid(), ...group })) };
  blocks.push(block);
}

function pushPairBlock(blocks: ResumeBlock[], pairs: Array<{ name: string; detail: string; meta: string; url: string }> | undefined, title: string) {
  if (!pairs?.length) return;
  const block = createBlock("pairs", title);
  block.content = { kind: "pairs", pairs: pairs.map((pair) => ({ id: uid(), ...pair })) };
  blocks.push(block);
}

function importWork(item: TimelineInput): TimelineItem {
  return timelineItem({ title: item.position, organization: item.name, location: item.location, url: item.url, description: item.summary || item.description, highlights: item.highlights, startDate: importedDate(item, "startDate"), endDate: importedDate(item, "endDate") });
}

function importVolunteer(item: TimelineInput): TimelineItem {
  return timelineItem({ title: item.position, organization: item.organization, url: item.url, description: item.summary, highlights: item.highlights, startDate: importedDate(item, "startDate"), endDate: importedDate(item, "endDate") });
}

function importEducation(item: TimelineInput, locale: Locale): TimelineItem {
  const score = item.score ? [`${locale === "tr" ? "Not" : "Score"}: ${item.score}`] : [];
  return timelineItem({ title: [item.studyType, item.area].filter(Boolean).join(" — "), organization: item.institution, url: item.url, highlights: [...score, ...(item.courses ?? [])], startDate: importedDate(item, "startDate"), endDate: importedDate(item, "endDate") });
}

function importProject(item: TimelineInput): TimelineItem {
  const keywords = "keywords" in item && Array.isArray(item.keywords) ? item.keywords.filter((value): value is string => typeof value === "string") : [];
  return timelineItem({ title: item.name, organization: item.entity, url: item.url, description: item.description, highlights: [...(item.highlights ?? []), ...keywords], startDate: importedDate(item, "startDate"), endDate: importedDate(item, "endDate") });
}

function timelineItem(input: Partial<Omit<TimelineItem, "id">>): TimelineItem {
  const defined = Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  ) as Partial<Omit<TimelineItem, "id">>;
  return { id: uid(), title: "", organization: "", location: "", startDate: "", endDate: "", url: "", description: "", highlights: [], ...defined };
}

function freshDocument(document: ResumeDocument) {
  const timestamp = new Date().toISOString();
  return { ...structuredClone(document), id: uid(), createdAt: timestamp, updatedAt: timestamp };
}

function hasStandardContent(resume: JsonResume) {
  const basics = resume.basics;
  if (basics && [basics.name, basics.label, basics.email, basics.phone, basics.summary].some((value) => value?.trim())) return true;
  return [resume.work, resume.volunteer, resume.education, resume.projects, resume.skills, resume.languages, resume.interests, resume.awards, resume.certificates, resume.publications, resume.references].some((items) => Boolean(items?.length));
}

type SectionName = "summary" | "work" | "volunteer" | "education" | "projects" | "skills" | "languages" | "interests" | "awards" | "certificates" | "publications" | "references";
const SECTION_ALIASES: Record<SectionName, string[]> = {
  summary: ["profesyonel ozet", "ozet", "hakkimda", "professional summary", "summary", "profile"],
  work: ["deneyim", "is deneyimi", "experience", "work experience", "employment"],
  volunteer: ["gonullu calismalar", "gonulluluk", "volunteering", "volunteer"],
  education: ["egitim", "education"], projects: ["projeler", "projects"],
  skills: ["yetkinlikler", "beceriler", "skills", "technical skills"],
  languages: ["diller", "languages"], interests: ["ilgi alanlari", "hobiler", "interests", "hobbies"],
  awards: ["oduller", "awards"], certificates: ["sertifikalar", "certificates", "certifications"],
  publications: ["yayinlar", "publications"], references: ["referanslar", "references"],
};

function classifySection(title: string): SectionName | null {
  const normalized = normalizeText(title);
  for (const [section, aliases] of Object.entries(SECTION_ALIASES) as Array<[SectionName, string[]]>) {
    if (aliases.includes(normalized)) return section;
  }
  return null;
}

function dateRange(item: Pick<TimelineItem, "startDate" | "endDate">) {
  return { ...singleDate(item.startDate, "startDate"), ...singleDate(item.endDate, "endDate") };
}

function singleDate(value: string, field: "startDate" | "endDate" | "date" | "releaseDate") {
  const trimmed = value.trim();
  if (!trimmed) return {};
  return ISO_DATE.test(trimmed) ? { [field]: trimmed } : { [`x-${field}Text`]: trimmed };
}

function importedDate(item: Record<string, unknown>, field: "startDate" | "endDate" | "date" | "releaseDate") {
  const value = item[field] ?? item[`x-${field}Text`];
  return typeof value === "string" ? value : "";
}

function exportUrl(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[\w.-]+\.[a-z]{2,}(?:\/.*)?$/i.test(trimmed)) return `https://${trimmed}`;
  return undefined;
}

function nonEmpty(values: string[]) {
  const filtered = values.filter((value) => value.trim());
  return filtered.length ? filtered : undefined;
}

function cleanObject<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(Object.entries(value).filter(([, current]) => current !== undefined && current !== ""));
}
