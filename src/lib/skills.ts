import { createBlock, uid } from "@/lib/blocks";
import { normalizeText, tokenize } from "@/lib/ats";
import type { Locale, ResumeDocument, TagGroup } from "@/types/resume";

const genericPostingWords: Record<Locale, Set<string>> = {
  tr: new Set([
    "aranıyor", "arıyoruz", "aday", "başvuru", "başvur", "deneyim", "deneyimli", "ekip", "görev",
    "iş", "pozisyon", "tercihen", "sorumluluk", "sahip", "çalışacak", "çalışma", "yıl", "yıllık",
  ]),
  en: new Set([
    "apply", "applicant", "candidate", "experience", "experienced", "job", "position", "preferred",
    "responsibilities", "responsibility", "role", "team", "work", "working", "year", "years",
  ]),
};

/** İlandan, kullanıcıya gösterilecek kısa ve deterministik bir yetkinlik listesi çıkarır. */
export function extractSkillSuggestions(
  jobDescription: string,
  locale: Locale,
  existingSkills: readonly string[] = [],
) {
  const existing = new Set(existingSkills.map(normalizeText));
  return tokenize(jobDescription, locale)
    .filter((keyword) => keyword.length >= 2)
    .filter((keyword) => !/^\d+$/.test(keyword))
    .filter((keyword) => ![...genericPostingWords[locale]].some((word) => normalizeText(word) === keyword))
    .filter((keyword) => !existing.has(normalizeText(keyword)))
    .map((keyword) => keywordDisplayValue(jobDescription, keyword, locale))
    .slice(0, 12);
}

/** İlandaki normalize edilmiş anahtar kelimeyi, özgün yazımıyla gösterir. */
export function keywordDisplayValue(source: string, keyword: string, locale: Locale) {
  const normalizedKeyword = tokenize(keyword, locale)[0] ?? normalizeText(keyword);
  const candidates = source
    .split(/\s+/)
    .map((value) => value.replace(/^[^\p{L}\p{N}+#.]+|[^\p{L}\p{N}+#.]+$/gu, ""))
    .map((value) => value.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);

  return candidates.find((candidate) => tokenize(candidate, locale).includes(normalizedKeyword)) ?? keyword;
}

/**
 * Bir anahtar kelimeyi ilk görünür etiket bloğundaki "Anahtar Yetkinlikler"
 * grubuna ekler. Uygun blok yoksa kullanıcı adına görünür bir yetkinlik bloğu kurar.
 */
export function addKeywordToSkills(document: ResumeDocument, keyword: string): ResumeDocument {
  const value = keyword.trim();
  const normalizedKeyword = normalizeText(value);
  if (!normalizedKeyword) return document;

  const targetIndex = document.blocks.findIndex(
    (block) => block.visible && block.content.kind === "tags",
  );
  const groupLabel = document.locale === "tr" ? "Anahtar Yetkinlikler" : "Core Skills";

  if (targetIndex === -1) {
    const block = createBlock("tags", document.locale === "tr" ? "Yetkinlikler" : "Skills");
    block.content = {
      kind: "tags",
      groups: [{ id: uid(), label: groupLabel, tags: [value] }],
    };
    return { ...document, blocks: [...document.blocks, block] };
  }

  const target = document.blocks[targetIndex];
  if (target.content.kind !== "tags") return document;
  const alreadyPresent = target.content.groups.some((group) =>
    group.tags.some((tag) => normalizeText(tag) === normalizedKeyword),
  );
  if (alreadyPresent) return document;

  const groupIndex = target.content.groups.findIndex(
    (group) => normalizeText(group.label) === normalizeText(groupLabel),
  );
  const groups: TagGroup[] = target.content.groups.map((group) => ({
    ...group,
    tags: [...group.tags],
  }));

  if (groupIndex >= 0) {
    groups[groupIndex].tags.push(value);
  } else {
    groups.push({ id: uid(), label: groupLabel, tags: [value] });
  }

  return {
    ...document,
    blocks: document.blocks.map((block, index) =>
      index === targetIndex ? { ...target, content: { kind: "tags", groups } } : block,
    ),
  };
}
