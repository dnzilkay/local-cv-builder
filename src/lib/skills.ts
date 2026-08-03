import { createBlock, uid } from "@/lib/blocks";
import { postingNoise, skillDictionary } from "@/lib/skill-dictionary";
import { allStopWords, normalizeText, words } from "@/lib/text";
import type { ResumeDocument, TagGroup } from "@/types/resume";

/**
 * İlan metninden yetkinlik çıkarımı.
 *
 * Yaklaşım: metni baştan sona tarayıp sözlükteki ifadeleri eşleştirmek. Uzun
 * ifade önce denenir; böylece "Jetpack Compose" tek parça yakalanır, "Compose"
 * ayrıca sayılmaz. Sıralama, terimin ilanda kaç kez ve hangi bölümde geçtiğine
 * bakar: gereksinim bölümündeki bir terim, şirket tanıtımındakinden ağır basar.
 *
 * Eski davranış ilanın ilk N kelimesini döndürüyordu; bir ilanın ilk satırları
 * çoğu zaman başlık, adres ve çalışma düzeni olduğu için sonuç kullanılamazdı.
 */

/** Gereksinim/sorumluluk başlıkları: buradaki terimler asıl aranan yetkinliktir. */
const BOOSTED_SECTION =
  /what you.{0,4}do|who you are|requirement|qualification|responsibilit|bonus point|nice to have|must have|technical skill|aranan|nitelik|gorev|sorumluluk|tercihen|beklenti|aradigimiz|is tanimi/;

/** Şirket tanıtımı ve yan haklar: terim geçse bile aranan yetkinlik olma ihtimali düşük. */
const MUTED_SECTION =
  /^about\b|why join|what we offer|we offer|benefit|perk|hakkimizda|hakkinda|biz kimiz|neden biz|yan hak|sunduklarimiz/;

const BOOSTED_WEIGHT = 2;
const MUTED_WEIGHT = 0.4;
const DEFAULT_WEIGHT = 1;

/**
 * Türkçe ekler. Ek soyulmuş biçim yalnızca sözlükte karşılığı varsa kabul
 * edildiği için fazla soymanın zararı yok: "React'e" → "react" eşleşir,
 * "kotluk" → "kot" sözlükte olmadığı için sessizce elenir.
 * Liste `normalizeText` çıktısına göre yazıldı (ı→i, aksan yok).
 */
const TURKISH_SUFFIXES = [
  "lerinde", "larinda", "lerini", "larini", "lerde", "larda", "lerin", "larin",
  "inde", "unde", "leri", "lari", "nin", "nun", "den", "dan", "ten", "tan",
  "ler", "lar", "nde", "nda", "de", "da", "te", "ta", "in", "un", "si", "su",
  "li", "lu", "ye", "ya", "e", "a", "i", "u",
];

type SkillIndex = { phrases: Map<string, string>; maxWords: number };

let cachedIndex: SkillIndex | null = null;

function skillIndex(): SkillIndex {
  if (cachedIndex) return cachedIndex;
  const phrases = new Map<string, string>();
  let maxWords = 1;
  for (const entry of skillDictionary) {
    for (const variant of [entry.label, ...(entry.aliases ?? [])]) {
      const parts = words(variant);
      if (!parts.length) continue;
      const key = parts.join(" ");
      // İlk tanım kazanır: aynı yazım iki girdide geçerse sözlük sırası belirler.
      if (!phrases.has(key)) phrases.set(key, entry.label);
      maxWords = Math.max(maxWords, parts.length);
    }
  }
  cachedIndex = { phrases, maxWords };
  return cachedIndex;
}

const noiseSet = new Set(postingNoise.map((word) => words(word).join(" ")));

/** Ek soyarak sözlükte karşılık arar; bulunamazsa undefined döner. */
function resolveWithSuffix(token: string, phrases: Map<string, string>) {
  const direct = phrases.get(token);
  if (direct) return direct;
  for (const suffix of TURKISH_SUFFIXES) {
    if (!token.endsWith(suffix)) continue;
    const stem = token.slice(0, -suffix.length);
    if (stem.length < 3) continue;
    const match = phrases.get(stem);
    if (match) return match;
  }
  return undefined;
}

function sectionWeight(normalizedLine: string, rawLine: string, current: number) {
  // Başlıklar kısadır ve madde işaretiyle başlamaz; uzun cümleler bölüm değiştirmez.
  const isHeading = normalizedLine.split(" ").length <= 8 && !/^\s*[•\-*·]/.test(rawLine);
  if (!isHeading) return current;
  if (BOOSTED_SECTION.test(normalizedLine)) return BOOSTED_WEIGHT;
  if (MUTED_SECTION.test(normalizedLine)) return MUTED_WEIGHT;
  return current;
}

/** Sözlük dışı terimleri özgün yazımıyla gösterebilmek için ilk yazımı saklar. */
function originalSpellings(source: string) {
  const map = new Map<string, string>();
  for (const raw of source.split(/\s+/)) {
    const cleaned = raw.replace(/^[^\p{L}\p{N}+#.]+|[^\p{L}\p{N}+#.]+$/gu, "");
    if (!cleaned) continue;
    const key = words(cleaned).join(" ");
    if (key && !key.includes(" ") && !map.has(key)) map.set(key, cleaned);
  }
  return map;
}

/** KYC, SDK, TEFAS, C++ gibi sözlükte olmayan ama açıkça terim olan yazımlar. */
const ACRONYM = /^[A-ZÇĞİÖŞÜ0-9][A-ZÇĞİÖŞÜ0-9+#./-]{1,7}$/;

type Candidate = { label: string; score: number; order: number; lines: number; lastLine: number };

/** Kısaltma yedeğinin kabul eşiği: terim en az bu kadar farklı satırda geçmeli. */
const ACRONYM_MIN_LINES = 2;

/** İlandaki bir yetkinlik ve o ilandaki ağırlığı. */
export type PostingSkill = { label: string; weight: number };

/**
 * İlandaki yetkinlikleri önem sırasına göre, ağırlıklarıyla döndürür. Ağırlık
 * ölçütü: terimin geçtiği satır sayısı × o satırların bölüm katsayısı.
 */
export function extractPostingSkillsRanked(source: string): PostingSkill[] {
  const text = source.trim();
  if (!text) return [];

  const { phrases, maxWords } = skillIndex();
  const spellings = originalSpellings(text);
  const found = new Map<string, Candidate>();
  const unknown = new Map<string, Candidate>();
  let order = 0;
  let weight = DEFAULT_WEIGHT;
  const lines = text.split(/\r?\n/);

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const rawLine = lines[lineIndex];
    const normalizedLine = normalizeText(rawLine);
    if (!normalizedLine) continue;
    weight = sectionWeight(normalizedLine, rawLine, weight);

    const tokens = words(rawLine);
    for (let index = 0; index < tokens.length; ) {
      let label: string | undefined;
      let length = 1;

      for (let size = Math.min(maxWords, tokens.length - index); size >= 1; size -= 1) {
        const phrase = tokens.slice(index, index + size).join(" ");
        const match = size === 1 ? resolveWithSuffix(phrase, phrases) : phrases.get(phrase);
        if (match) {
          label = match;
          length = size;
          break;
        }
      }

      if (label) {
        record(found, label, weight, lineIndex, () => (order += 1));
      } else {
        const token = tokens[index];
        const spelling = spellings.get(token);
        if (
          token.length >= 2 &&
          !noiseSet.has(token) &&
          !allStopWords.has(token) &&
          !/^[\d.]+$/.test(token) &&
          spelling &&
          ACRONYM.test(spelling)
        ) {
          record(unknown, spelling, weight, lineIndex, () => (order += 1));
        }
      }

      index += length;
    }
  }

  // Sözlük eşleşmeleri her zaman önce; kısaltmalar yalnızca gerçekten tekrar
  // ediyorsa kalan yeri doldurur — tek geçen "US", "QA" gibi kırıntılar elenir.
  const acronyms = new Map(
    [...unknown].filter(([, candidate]) => candidate.lines >= ACRONYM_MIN_LINES),
  );
  return [...rank(found), ...rank(acronyms)];
}

/**
 * Bir terim aynı satırda kaç kez geçerse geçsin bir kez puanlanır. Aksi hâlde
 * eş adları tek cümlede sıralanan terimler ("application signing, publishing,
 * and release management") yapay olarak öne çıkıyordu.
 */
function record(
  target: Map<string, Candidate>,
  label: string,
  weight: number,
  lineIndex: number,
  next: () => number,
) {
  const current = target.get(label);
  if (!current) {
    target.set(label, { label, score: weight, order: next(), lines: 1, lastLine: lineIndex });
    return;
  }
  if (current.lastLine === lineIndex) return;
  current.score += weight;
  current.lines += 1;
  current.lastLine = lineIndex;
}

function rank(candidates: Map<string, Candidate>): PostingSkill[] {
  return [...candidates.values()]
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((candidate) => ({ label: candidate.label, weight: candidate.score }));
}

/** Yalnızca etiketler; sıralama `extractPostingSkillsRanked` ile aynıdır. */
export function extractPostingSkills(source: string): string[] {
  return extractPostingSkillsRanked(source).map((skill) => skill.label);
}

/**
 * İlandan, kullanıcıya gösterilecek kısa öneri listesi. CV'de zaten yazan
 * yetkinlikler elenir; kalanlar önem sırasıyla gelir.
 */
export function extractSkillSuggestions(
  jobDescription: string,
  existingSkills: readonly string[] = [],
  limit = 12,
) {
  const existing = new Set(existingSkills.map((skill) => normalizeText(skill)));
  return extractPostingSkills(jobDescription)
    .filter((label) => !existing.has(normalizeText(label)))
    .slice(0, limit);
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
