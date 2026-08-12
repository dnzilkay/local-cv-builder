import { createBlock, createTimelineItem, uid } from "@/lib/blocks";
import { normalizeText } from "@/lib/ats";
import { resolveSkillName, skillGroupForSuggestion } from "@/lib/skills";
import type {
  BlockKind,
  ContactField,
  ResumeBlock,
  ResumeDocument,
  TimelineItem,
  WizardExtra,
} from "@/types/resume";

export type WizardPurpose = "summary" | "experience" | "education" | "skills" | WizardExtra;
export type ContactKind = "email" | "phone" | "location" | "linkedin" | "github" | "website";

const purposeDefinition: Record<WizardPurpose, { kind: BlockKind; tr: string; en: string }> = {
  summary: { kind: "text", tr: "Profesyonel Özet", en: "Professional Summary" },
  experience: { kind: "timeline", tr: "Deneyim", en: "Experience" },
  education: { kind: "timeline", tr: "Eğitim", en: "Education" },
  skills: { kind: "tags", tr: "Yetkinlikler", en: "Skills" },
  projects: { kind: "timeline", tr: "Projeler", en: "Projects" },
  certifications: { kind: "pairs", tr: "Sertifikalar", en: "Certifications" },
  languages: { kind: "pairs", tr: "Diller", en: "Languages" },
  volunteering: { kind: "timeline", tr: "Gönüllülük", en: "Volunteering" },
  publications: { kind: "pairs", tr: "Yayınlar", en: "Publications" },
  awards: { kind: "pairs", tr: "Ödüller", en: "Awards" },
};

const contactDefinition: Record<ContactKind, { tr: string; en: string; aliases: string[] }> = {
  email: { tr: "E-posta", en: "Email", aliases: ["e posta", "email", "mail"] },
  phone: { tr: "Telefon", en: "Phone", aliases: ["telefon", "phone", "mobile"] },
  location: { tr: "Konum", en: "Location", aliases: ["konum", "location", "adres", "address"] },
  linkedin: { tr: "LinkedIn", en: "LinkedIn", aliases: ["linkedin"] },
  github: { tr: "GitHub", en: "GitHub", aliases: ["github"] },
  website: { tr: "Web sitesi", en: "Website", aliases: ["web sitesi", "website", "portfolio", "portfolyo"] },
};

function labelFor(document: ResumeDocument, purpose: WizardPurpose) {
  const definition = purposeDefinition[purpose];
  return document.locale === "tr" ? definition.tr : definition.en;
}

function findPurposeIndex(document: ResumeDocument, purpose: WizardPurpose) {
  const definition = purposeDefinition[purpose];
  const knownTitles = [definition.tr, definition.en].map(normalizeText);
  const exact = document.blocks.findIndex(
    (block) => block.content.kind === definition.kind && knownTitles.includes(normalizeText(block.title)),
  );
  if (exact >= 0) return exact;

  // Başlangıçtaki dört temel blok yeniden adlandırılmış olsa da sıraları üzerinden
  // kurtarılabilir. Ek bölümlerde yanlış bloğu sahiplenmemek için fallback yapılmaz.
  if (purpose === "summary") return document.blocks.findIndex((block) => block.content.kind === "text");
  if (purpose === "skills") return document.blocks.findIndex((block) => block.content.kind === "tags");
  if (purpose === "experience" || purpose === "education") {
    const timelines = document.blocks
      .map((block, index) => ({ block, index }))
      .filter(({ block }) => block.content.kind === "timeline");
    return timelines[purpose === "experience" ? 0 : 1]?.index ?? -1;
  }
  return -1;
}

export function getWizardBlock(document: ResumeDocument, purpose: WizardPurpose) {
  const index = findPurposeIndex(document, purpose);
  return index >= 0 ? document.blocks[index] : null;
}

export function ensureWizardBlock(document: ResumeDocument, purpose: WizardPurpose) {
  const index = findPurposeIndex(document, purpose);
  if (index >= 0) return document;
  const definition = purposeDefinition[purpose];
  return { ...document, blocks: [...document.blocks, createBlock(definition.kind, labelFor(document, purpose))] };
}

export function updateWizardBlock(
  document: ResumeDocument,
  purpose: WizardPurpose,
  updater: (block: ResumeBlock) => ResumeBlock,
) {
  const ensured = ensureWizardBlock(document, purpose);
  const index = findPurposeIndex(ensured, purpose);
  return {
    ...ensured,
    blocks: ensured.blocks.map((block, blockIndex) => blockIndex === index ? updater(block) : block),
  };
}

function contactIndex(document: ResumeDocument, kind: ContactKind) {
  const aliases = contactDefinition[kind].aliases;
  return document.header.fields.findIndex((field) => {
    const label = normalizeText(field.label);
    return aliases.some((alias) => label.includes(normalizeText(alias)));
  });
}

export function getContactValue(document: ResumeDocument, kind: ContactKind) {
  const index = contactIndex(document, kind);
  return index >= 0 ? document.header.fields[index].value : "";
}

export function setContactValue(document: ResumeDocument, kind: ContactKind, value: string) {
  const index = contactIndex(document, kind);
  const definition = contactDefinition[kind];
  const fields = document.header.fields.map((field) => ({ ...field }));
  if (index >= 0) {
    fields[index] = { ...fields[index], value };
  } else {
    const field: ContactField = {
      id: uid(),
      label: document.locale === "tr" ? definition.tr : definition.en,
      value,
      href: "",
      visible: true,
    };
    fields.push(field);
  }
  return { ...document, header: { ...document.header, fields } };
}

export function getTimelineItems(document: ResumeDocument, purpose: WizardPurpose) {
  const block = getWizardBlock(document, purpose);
  return block?.content.kind === "timeline" ? block.content.items : [];
}

export function updateTimelineItem(
  document: ResumeDocument,
  purpose: WizardPurpose,
  itemIndex: number,
  patch: Partial<TimelineItem>,
) {
  return updateWizardBlock(document, purpose, (block) => {
    if (block.content.kind !== "timeline") return block;
    const items = block.content.items.length ? block.content.items : [createTimelineItem()];
    return {
      ...block,
      visible: true,
      content: {
        kind: "timeline",
        items: items.map((item, index) => index === itemIndex ? { ...item, ...patch } : item),
      },
    };
  });
}

export function addTimelineItem(document: ResumeDocument, purpose: WizardPurpose) {
  return updateWizardBlock(document, purpose, (block) => block.content.kind === "timeline"
    ? { ...block, visible: true, content: { kind: "timeline", items: [...block.content.items, createTimelineItem()] } }
    : block);
}

export function removeTimelineItem(document: ResumeDocument, purpose: WizardPurpose, itemIndex: number) {
  return updateWizardBlock(document, purpose, (block) => {
    if (block.content.kind !== "timeline") return block;
    const items = block.content.items.filter((_, index) => index !== itemIndex);
    return { ...block, content: { kind: "timeline", items: items.length ? items : [createTimelineItem()] } };
  });
}

export function setSummary(document: ResumeDocument, text: string) {
  return updateWizardBlock(document, "summary", (block) => block.content.kind === "text"
    ? { ...block, visible: true, content: { kind: "text", text } }
    : block);
}

export function getSummary(document: ResumeDocument) {
  const block = getWizardBlock(document, "summary");
  return block?.content.kind === "text" ? block.content.text : "";
}

export function setSkillGroup(document: ResumeDocument, label: string, tags: string[]) {
  const normalizedLabel = normalizeText(label);
  return updateWizardBlock(document, "skills", (block) => {
    if (block.content.kind !== "tags") return block;
    const groups = block.content.groups.map((group) => ({ ...group, tags: [...group.tags] }));
    const index = groups.findIndex((group) => normalizeText(group.label) === normalizedLabel);
    const cleaned = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))];
    if (index >= 0) groups[index] = { ...groups[index], label, tags: cleaned };
    else groups.push({ id: uid(), label, tags: cleaned });
    return { ...block, visible: true, content: { kind: "tags", groups } };
  });
}

export function getSkillGroup(document: ResumeDocument, label: string) {
  const block = getWizardBlock(document, "skills");
  if (block?.content.kind !== "tags") return [];
  const normalizedLabel = normalizeText(label);
  return block.content.groups.find((group) => normalizeText(group.label) === normalizedLabel)?.tags ?? [];
}

const suggestedGroupLabels = new Set(["ilandan", "from posting", "job suggestions"].map(normalizeText));

function skillGroupLabel(document: ResumeDocument, group: "tools" | "methods") {
  if (document.locale === "tr") return group === "tools" ? "Araçlar" : "Yöntemler";
  return group === "tools" ? "Tools" : "Methods";
}

function skillIdentity(value: string) {
  return normalizeText(resolveSkillName(value, "en"));
}

/**
 * Eski sihirbazın oluşturduğu "İlandan" kaynak grubunu kullanıcıya anlamlı
 * Araçlar/Yöntemler gruplarına dağıtır. Kullanıcının kendi grup seçimlerine
 * dokunmaz; yalnızca kaynak etiketi taşıyan eski grupları dönüştürür.
 */
export function organizeSuggestedSkillGroups(document: ResumeDocument) {
  const block = getWizardBlock(document, "skills");
  if (block?.content.kind !== "tags") return document;
  const sourceGroups = block.content.groups.filter((group) => suggestedGroupLabels.has(normalizeText(group.label)));
  if (!sourceGroups.length) return document;

  return updateWizardBlock(document, "skills", (current) => {
    if (current.content.kind !== "tags") return current;
    const groups = current.content.groups
      .filter((group) => !suggestedGroupLabels.has(normalizeText(group.label)))
      .map((group) => ({ ...group, tags: [...group.tags] }));
    const existing = new Set(groups.flatMap((group) => group.tags).map(skillIdentity));

    for (const tag of sourceGroups.flatMap((group) => group.tags)) {
      const identity = skillIdentity(tag);
      if (!identity || existing.has(identity)) continue;
      existing.add(identity);
      const label = skillGroupLabel(document, skillGroupForSuggestion(tag));
      const aliases = document.locale === "tr"
        ? label === "Araçlar" ? ["Araçlar", "Tools"] : ["Yöntemler", "Methods"]
        : label === "Tools" ? ["Tools", "Araçlar"] : ["Methods", "Yöntemler"];
      let target = groups.find((group) => aliases.some((alias) => normalizeText(group.label) === normalizeText(alias)));
      if (!target) {
        target = { id: uid(), label, tags: [] };
        groups.push(target);
      }
      target.tags.push(tag);
    }

    return { ...current, content: { kind: "tags", groups } };
  });
}

/** İlan önerisini kaynak adı oluşturmadan doğrudan doğru gruba ekler. */
export function addSuggestedSkill(document: ResumeDocument, suggestion: string) {
  const organized = organizeSuggestedSkillGroups(document);
  const label = skillGroupLabel(organized, skillGroupForSuggestion(suggestion));
  const current = getSkillGroup(organized, label);
  if (current.some((tag) => skillIdentity(tag) === skillIdentity(suggestion))) return organized;
  return setSkillGroup(organized, label, [...current, suggestion]);
}

export function setNoExperience(document: ResumeDocument, noExperience: boolean) {
  const wizard = document.wizard;
  const next = wizard ? { ...document, wizard: { ...wizard, noExperience } } : document;
  return updateWizardBlock(next, "experience", (block) => ({ ...block, visible: !noExperience }));
}

export function toggleWizardExtra(document: ResumeDocument, extra: WizardExtra) {
  const wizard = document.wizard;
  if (!wizard) return document;
  const selected = wizard.selectedExtras.includes(extra);
  const selectedExtras = selected
    ? wizard.selectedExtras.filter((item) => item !== extra)
    : [...wizard.selectedExtras, extra];
  const ensured = ensureWizardBlock(document, extra);
  return updateWizardBlock(
    { ...ensured, wizard: { ...wizard, selectedExtras } },
    extra,
    (block) => ({ ...block, visible: !selected }),
  );
}

export function getPairItem(document: ResumeDocument, purpose: WizardPurpose) {
  const block = getWizardBlock(document, purpose);
  return block?.content.kind === "pairs" ? block.content.pairs[0] : null;
}

export function updatePairItem(
  document: ResumeDocument,
  purpose: WizardPurpose,
  patch: Partial<{ name: string; detail: string; meta: string; url: string }>,
) {
  return updateWizardBlock(document, purpose, (block) => {
    if (block.content.kind !== "pairs") return block;
    const current = block.content.pairs[0] ?? { id: uid(), name: "", detail: "", meta: "", url: "" };
    return { ...block, visible: true, content: { kind: "pairs", pairs: [{ ...current, ...patch }] } };
  });
}
