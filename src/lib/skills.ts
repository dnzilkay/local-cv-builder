import { createBlock, uid } from "@/lib/blocks";
import { postingNoise, skillDictionary, turkishSkillLabels } from "@/lib/skill-dictionary";
import { allStopWords, normalizeText, words } from "@/lib/text";
import type { Locale, ResumeDocument, TagGroup } from "@/types/resume";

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
  /what you.{0,4}do|what we.{0,4}looking for|who you are|your profile|requirement|qualification|responsibilit|bonus point|big plus|nice to have|must have|technical skill|aranan|nitelik|gorev|sorumluluk|tercihen|beklenti|aradigimiz|is tanimi|profil/;

/** Şirket tanıtımı, yan haklar ve süreç anlatımı: aranan yetkinlik olma ihtimali düşük. */
const MUTED_SECTION =
  /^about\b|why join|what we offer|we offer|benefit|perk|hiring process|our process|how to apply|note on ai|hakkimizda|hakkinda|biz kimiz|neden biz|yan hak|sunduklarimiz|basvuru sureci|surecimiz/;

/** Hedef pozisyonda geçen terim, ilanın herhangi bir satırından ağır basar. */
const TARGET_ROLE_WEIGHT = 4;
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

/**
 * İfadeyi sözlükte arar; bulamazsa son kelimenin ekini soyup yeniden dener.
 * Türkçede çekim son kelimeye biner: "kod incelemeleri" → "kod inceleme",
 * "mikroservislerde" → "mikroservis".
 */
function resolvePhrase(parts: readonly string[], phrases: Map<string, string>) {
  const direct = phrases.get(parts.join(" "));
  if (direct) return direct;
  const last = parts[parts.length - 1];
  const head = parts.slice(0, -1);
  for (const suffix of TURKISH_SUFFIXES) {
    if (!last.endsWith(suffix)) continue;
    const stem = last.slice(0, -suffix.length);
    if (stem.length < 3) continue;
    const match = phrases.get([...head, stem].join(" "));
    if (match) return match;
  }
  return undefined;
}

function sectionWeight(normalizedLine: string, rawLine: string, current: number) {
  // Başlık: kısa, madde işaretiyle başlamayan ve cümle noktalamasıyla bitmeyen
  // satır. Son koşul şart, çünkü aksi hâlde içinde bölüm kelimesi geçen kısa bir
  // cümle ("Docker ile ilgili bir görev vereceğiz.") bölümü yanlışlıkla çevirir.
  const line = rawLine.trim();
  const isHeading =
    normalizedLine.split(" ").length <= 8 && !/^[•\-*·]/.test(line) && !/[.,;]$/.test(line);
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
 *
 * `targetRole` verilirse (sihirbazdaki "hedef pozisyon") oradaki terimler en
 * ağır katsayıyı alır. Buna ihtiyaç var çünkü ilan metni pozisyonun çekirdek
 * teknolojisini bir kez anıp geçebiliyor: "Java Yazılım Mühendisi" ilanında
 * Java tek satırda, "ekip yönetimi" iki satırda geçtiği için sıralama yanılıyor.
 */
export function extractPostingSkillsRanked(source: string, targetRole = ""): PostingSkill[] {
  const text = source.trim();
  if (!text) return [];

  const { phrases, maxWords } = skillIndex();
  const spellings = originalSpellings(`${targetRole}\n${text}`);
  const found = new Map<string, Candidate>();
  const unknown = new Map<string, Candidate>();
  let order = 0;

  const scan = (rawLine: string, weight: number, lineIndex: number) => {
    const tokens = words(rawLine);
    for (let index = 0; index < tokens.length; ) {
      let label: string | undefined;
      let length = 1;

      for (let size = Math.min(maxWords, tokens.length - index); size >= 1; size -= 1) {
        const match = resolvePhrase(tokens.slice(index, index + size), phrases);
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
  };

  // Hedef pozisyon önce taranır: hem en ağır katsayıyı alır hem de eşit puanda
  // sıralamada öne geçer.
  if (targetRole.trim()) scan(targetRole, TARGET_ROLE_WEIGHT, -1);

  let weight = DEFAULT_WEIGHT;
  const lines = text.split(/\r?\n/);
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const rawLine = lines[lineIndex];
    const normalizedLine = normalizeText(rawLine);
    if (!normalizedLine) continue;
    weight = sectionWeight(normalizedLine, rawLine, weight);
    scan(rawLine, weight, lineIndex);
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
export function extractPostingSkills(source: string, targetRole = ""): string[] {
  return extractPostingSkillsRanked(source, targetRole).map((skill) => skill.label);
}

/**
 * İlandan, kullanıcıya gösterilecek kısa öneri listesi. CV'de zaten yazan
 * yetkinlikler elenir; kalanlar önem sırasıyla gelir.
 */
export function extractSkillSuggestions(
  jobDescription: string,
  existingSkills: readonly string[] = [],
  limit = 12,
  targetRole = "",
  locale: Locale = "en",
) {
  const existing = new Set(existingSkills.map(canonicalSkillKey));
  return extractPostingSkills(jobDescription, targetRole)
    .filter((label) => !existing.has(canonicalSkillKey(label)))
    .slice(0, limit)
    .map((label) => localizeSkillName(label, locale));
}

type SearchableSkill = {
  canonical: string;
  normalizedCanonical: string;
  order: number;
  variants: string[];
};

const searchableSkills: SearchableSkill[] = skillDictionary.map((entry, order) => ({
  canonical: entry.label,
  normalizedCanonical: normalizeText(entry.label),
  order,
  variants: [...new Set([
    entry.label,
    turkishSkillLabels[entry.label],
    ...(entry.aliases ?? []),
  ].filter((value): value is string => Boolean(value)).map(normalizeText))],
}));

const skillByVariant = new Map<string, SearchableSkill>();
for (const skill of searchableSkills) {
  for (const variant of skill.variants) {
    if (!skillByVariant.has(variant)) skillByVariant.set(variant, skill);
  }
}

const methodSkillKeys = new Set([
  ...Object.keys(turkishSkillLabels),
  "REST API",
  "GraphQL",
  "gRPC",
  "WebSocket",
  "Serverless",
  "SaaS",
  "IoT",
  "NoSQL",
  "OAuth",
  "JWT",
  "SAML",
  "MVVM",
  "MVC",
  "MVP",
  "SOLID",
  "Scrum",
  "Kanban",
  "CI/CD",
  "DevOps",
  "KYC",
  "AML",
  "SEO",
].map((value) => skillByVariant.get(normalizeText(value))?.normalizedCanonical ?? normalizeText(value)));

function canonicalSkillKey(value: string) {
  const normalizedValue = normalizeText(value);
  return skillByVariant.get(normalizedValue)?.normalizedCanonical ?? normalizedValue;
}

/** Kavramsal etiketi CV diline çevirir; teknoloji ve ürün adlarını korur. */
export function localizeSkillName(value: string, locale: Locale) {
  const skill = skillByVariant.get(normalizeText(value));
  if (!skill) return value.trim().replace(/\s+/g, " ");
  return locale === "tr" ? (turkishSkillLabels[skill.canonical] ?? skill.canonical) : skill.canonical;
}

/**
 * Kullanıcının yazdığı kısa sorgu için sözlükten kanonik yetkinlik adları önerir.
 * Etiketin kendisi kadar eş adları da aranır: "ts" → "TypeScript",
 * "powerbi" → "Power BI". Başlayan eşleşmeler, kelime başlangıçları ve içerme
 * eşleşmelerinden önce gelir.
 */
export function searchSkillSuggestions(
  query: string,
  existingSkills: readonly string[] = [],
  limit = 6,
  locale: Locale = "en",
) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return [];
  const existing = new Set(existingSkills.map(canonicalSkillKey));
  const seen = new Set<string>();

  return searchableSkills
    .map((skill) => {
      const score = Math.min(...skill.variants.map((variant) => {
        if (variant === normalizedQuery) return 0;
        if (variant.startsWith(normalizedQuery)) return 1;
        if (variant.split(" ").some((word) => word.startsWith(normalizedQuery))) return 2;
        if (variant.includes(normalizedQuery)) return 3;
        return Number.POSITIVE_INFINITY;
      }));
      return { ...skill, score };
    })
    .filter(({ normalizedCanonical, score }) => {
      if (!Number.isFinite(score) || existing.has(normalizedCanonical) || seen.has(normalizedCanonical)) return false;
      seen.add(normalizedCanonical);
      return true;
    })
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .slice(0, limit)
    .map(({ canonical }) => localizeSkillName(canonical, locale));
}

/** Eş adı kanonik etikete çevirir; sözlük dışındaki ifadeyi özgün yazımıyla korur. */
export function resolveSkillName(value: string, locale: Locale = "en") {
  const trimmed = value.trim().replace(/\s+/g, " ");
  const normalizedValue = normalizeText(trimmed);
  if (!normalizedValue) return "";
  return skillByVariant.has(normalizedValue) ? localizeSkillName(trimmed, locale) : trimmed;
}

/** Kullanıcının eklediği ifadenin öneri sözlüğünde bulunup bulunmadığını söyler. */
export function isKnownSkill(value: string) {
  const normalizedValue = normalizeText(value);
  return Boolean(normalizedValue && skillByVariant.has(normalizedValue));
}

/** İlan önerisini CV'deki iki anlaşılır yetkinlik grubundan birine yönlendirir. */
export function skillGroupForSuggestion(value: string): "tools" | "methods" {
  return methodSkillKeys.has(canonicalSkillKey(value)) ? "methods" : "tools";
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
