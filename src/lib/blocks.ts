import type {
  BlockContent,
  BlockKind,
  ColumnSlot,
  Locale,
  ResumeBlock,
} from "@/types/resume";

export const uid = () => crypto.randomUUID();

/** Blok tiplerinin insan okunur adları; tip seçicide ve blok ekleme menüsünde kullanılır. */
export const blockKindLabels: Record<Locale, Record<BlockKind, string>> = {
  tr: {
    text: "Serbest metin",
    timeline: "Zaman çizelgesi",
    tags: "Etiket grupları",
    pairs: "Ad–detay listesi",
    bullets: "Madde listesi",
    achievements: "Öne çıkanlar",
  },
  en: {
    text: "Free text",
    timeline: "Timeline",
    tags: "Tag groups",
    pairs: "Name–detail list",
    bullets: "Bullet list",
    achievements: "Key achievements",
  },
};

export const blockKindHints: Record<Locale, Record<BlockKind, string>> = {
  tr: {
    text: "Özet, hakkımda, kısa açıklama",
    timeline: "Deneyim, eğitim, projeler",
    tags: "Yetkinlikler, araçlar, teknolojiler",
    pairs: "Sertifikalar, diller, ödüller, referanslar",
    bullets: "İlgi alanları, kısa notlar",
    achievements: "Başarılar, güçlü yönler — yan yana kartlar",
  },
  en: {
    text: "Summary, about, short note",
    timeline: "Experience, education, projects",
    tags: "Skills, tools, technologies",
    pairs: "Certifications, languages, awards, references",
    bullets: "Interests, short notes",
    achievements: "Achievements, strengths — side-by-side cards",
  },
};

export function createEmptyContent(kind: BlockKind): BlockContent {
  switch (kind) {
    case "text":
      return { kind, text: "" };
    case "timeline":
      return { kind, items: [createTimelineItem()] };
    case "tags":
      return { kind, groups: [{ id: uid(), label: "", tags: [] }] };
    case "pairs":
      return { kind, pairs: [{ id: uid(), name: "", detail: "", meta: "", url: "" }] };
    case "bullets":
      return { kind, bullets: [{ id: uid(), text: "" }] };
    case "achievements":
      return { kind, items: [{ id: uid(), title: "", text: "", icon: "" }], columns: 2 };
  }
}

export function createTimelineItem() {
  return {
    id: uid(),
    title: "",
    organization: "",
    location: "",
    locationAlign: "left" as const,
    startDate: "",
    endDate: "",
    url: "",
    description: "",
    highlights: [""],
  };
}

export function createBlock(
  kind: BlockKind,
  title: string,
  column: ColumnSlot = "full",
): ResumeBlock {
  return { id: uid(), title, visible: true, column, style: {}, content: createEmptyContent(kind) };
}

/**
 * Bloğun tipini değiştirirken içeriği elden geldiğince taşır; hiçbir metin sessizce
 * kaybolmaz, aktarılamayan alanlar en yakın metin alanında toplanır.
 */
export function convertBlockContent(content: BlockContent, kind: BlockKind): BlockContent {
  if (content.kind === kind) return content;
  const lines = contentToLines(content);
  switch (kind) {
    case "text":
      return { kind, text: lines.join("\n") };
    case "bullets":
      return { kind, bullets: (lines.length ? lines : [""]).map((text) => ({ id: uid(), text })) };
    case "tags":
      return { kind, groups: [{ id: uid(), label: "", tags: lines.filter(Boolean) }] };
    case "pairs":
      return {
        kind,
        pairs: (lines.length ? lines : [""]).map((line) => ({
          id: uid(),
          name: line,
          detail: "",
          meta: "",
          url: "",
        })),
      };
    case "timeline":
      return {
        kind,
        items: (lines.length ? lines : [""]).map((line) => ({
          ...createTimelineItem(),
          title: line,
          highlights: [],
        })),
      };
    case "achievements":
      return {
        kind,
        columns: 2,
        items: (lines.length ? lines : [""]).map((line) => ({ id: uid(), title: line, text: "", icon: "" })),
      };
  }
}

/** Bloğun yalnızca kullanıcı içeriği; başlık dahil değildir. */
export function blockContentLines(block: ResumeBlock): string[] {
  return contentToLines(block.content);
}

function contentToLines(content: BlockContent): string[] {
  switch (content.kind) {
    case "text":
      return content.text.split("\n").filter((line) => line.trim().length > 0);
    case "bullets":
      return content.bullets.map((bullet) => bullet.text).filter(Boolean);
    case "tags":
      return content.groups.flatMap((group) =>
        group.label ? [`${group.label}: ${group.tags.join(", ")}`] : group.tags,
      );
    case "pairs":
      return content.pairs
        .map((pair) => [pair.name, pair.detail, pair.meta].filter(Boolean).join(" · "))
        .filter(Boolean);
    case "timeline":
      return content.items.flatMap((item) => [
        [item.title, item.organization].filter(Boolean).join(" — "),
        ...item.highlights.filter(Boolean),
      ]);
    case "achievements":
      return content.items
        .map((item) => [item.title, item.text].filter(Boolean).join(" — "))
        .filter(Boolean);
  }
}

/** Bir bloğun düz metin gövdesi; ATS analizi ve arama için kullanılır. */
export function blockText(block: ResumeBlock): string {
  return [block.title, ...contentToLines(block.content)].filter(Boolean).join("\n");
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
