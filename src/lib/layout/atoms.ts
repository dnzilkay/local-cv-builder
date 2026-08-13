import {
  hasPortrait,
  type AchievementItem,
  type ColumnSlot,
  type PairItem,
  type ResumeBlock,
  type ResumeDocument,
  type TagGroup,
  type TimelineItem,
} from "@/types/resume";

/**
 * Atom, sayfaya bölünürken parçalanamayan en küçük görsel birimdir. Bir blok
 * başlığı, bir deneyim kaydının başlık satırı, tek bir madde ya da bir paragraf
 * birer atomdur. Sayfalama bu listeyi kullanır; bölme kararları atom sınırlarında
 * verilir, böylece bir satır asla ortadan ikiye ayrılmaz.
 */
export type AtomRender =
  | { type: "header" }
  /** Başlıktan ayrılıp yan sütunun tepesine alınan portre. */
  | { type: "portrait" }
  /** Yan sütundaki portreden sonra akan iletişim bilgileri. */
  | { type: "contacts" }
  | {
      type: "blockHeading";
      title: string;
      icon?: "profile" | "experience" | "skills" | "languages" | "certificate" | "education";
    }
  | { type: "paragraph"; text: string }
  | {
      type: "timelineHead";
      item: TimelineItem;
      entryOrder?: "titleFirst" | "organizationFirst" | "titleOrganizationInline" | "organizationTitleInline";
    }
  | { type: "timelineBullet"; text: string; itemId: string; continuation?: boolean }
  | {
      type: "tagGroup";
      group: TagGroup;
      style?: "inline" | "pill" | "outline" | "grid" | "list" | "stacked";
      columns?: 1 | 2 | 3;
    }
  | { type: "pair"; pair: PairItem; style?: "text" | "meter" | "dots" | "list" | "stacked" | "colon" | "plain" | "pill" }
  | {
      type: "pairRow";
      items: PairItem[];
      columns: 2 | 3;
      style?: "text" | "meter" | "dots" | "list" | "stacked" | "colon" | "plain" | "pill";
    }
  | { type: "bullet"; text: string; continuation?: boolean }
  | { type: "achievementRow"; items: AchievementItem[]; columns: number };

export type LayoutAtom = {
  id: string;
  blockId: string;
  column: ColumnSlot;
  /** Bu atomun üstünde bırakılacak boşluk (pt). Sütun başına denk gelirse yok sayılır. */
  spaceBefore: number;
  /** Doğruysa atom, kendisinden sonra gelenle aynı sayfada kalmaya çalışır. */
  keepWithNext: boolean;
  breakBefore: boolean;
  /** Bloğa özel yazı boyutu geçersiz kılması uygulanmışsa gövde ve başlık ölçüleri (pt). */
  fontSize: number;
  headingSize: number;
  render: AtomRender;
};

export type AtomLineSplit = {
  sourceText: string;
  lines: string[];
};

/**
 * `buildAtoms` her belge güncellemesinde yeni nesneler üretir. Ölçüm katmanı için
 * önemli alanlar aynıysa atomun görünümü de aynıdır ve React mevcut DOM'u güvenle
 * yeniden kullanabilir.
 */
export function sameLayoutAtom(previous: LayoutAtom, next: LayoutAtom) {
  return (
    previous.id === next.id &&
    previous.blockId === next.blockId &&
    previous.column === next.column &&
    previous.spaceBefore === next.spaceBefore &&
    previous.keepWithNext === next.keepWithNext &&
    previous.breakBefore === next.breakBefore &&
    previous.fontSize === next.fontSize &&
    previous.headingSize === next.headingSize &&
    sameAtomRender(previous.render, next.render)
  );
}

function sameAtomRender(previous: AtomRender, next: AtomRender) {
  if (previous.type !== next.type) return false;

  switch (previous.type) {
    case "header":
    case "portrait":
    case "contacts":
      return true;
    case "blockHeading":
      return next.type === "blockHeading" && previous.title === next.title && previous.icon === next.icon;
    case "paragraph":
      return next.type === "paragraph" && previous.text === next.text;
    case "timelineHead":
      return (
        next.type === "timelineHead" &&
        previous.item === next.item &&
        previous.entryOrder === next.entryOrder
      );
    case "timelineBullet":
      return (
        next.type === "timelineBullet" &&
        previous.text === next.text &&
        previous.itemId === next.itemId &&
        previous.continuation === next.continuation
      );
    case "tagGroup":
      return (
        next.type === "tagGroup" &&
        previous.group === next.group &&
        previous.style === next.style &&
        previous.columns === next.columns
      );
    case "pair":
      return next.type === "pair" && previous.pair === next.pair && previous.style === next.style;
    case "pairRow":
      return (
        next.type === "pairRow" &&
        previous.columns === next.columns &&
        previous.style === next.style &&
        previous.items.length === next.items.length &&
        previous.items.every((item, index) => item === next.items[index])
      );
    case "bullet":
      return (
        next.type === "bullet" &&
        previous.text === next.text &&
        previous.continuation === next.continuation
      );
    case "achievementRow":
      return (
        next.type === "achievementRow" &&
        previous.columns === next.columns &&
        previous.items.length === next.items.length &&
        previous.items.every((item, index) => item === next.items[index])
      );
  }

  return false;
}

/** Yalnızca sayfa arasında güvenle bölünebilen düz metin atomlarının kaynağını verir. */
export function splittableAtomText(atom: LayoutAtom) {
  switch (atom.render.type) {
    case "paragraph":
    case "timelineBullet":
    case "bullet":
      return atom.render.text;
    default:
      return null;
  }
}

/**
 * Tarayıcının ölçtüğü satırları ayrı atomlara dönüştürür. İlk ve son iki satır
 * birlikte tutulmaya çalışılır; böylece sayfa başı/sonunda tek satır bırakılmaz.
 */
export function splitAtomsAtMeasuredLines(
  atoms: LayoutAtom[],
  splits: ReadonlyMap<string, AtomLineSplit>,
): LayoutAtom[] {
  return atoms.flatMap((atom) => {
    const sourceText = splittableAtomText(atom);
    const split = splits.get(atom.id);
    if (
      sourceText === null ||
      !split ||
      split.sourceText !== sourceText ||
      split.lines.length <= 1 ||
      split.lines.join("") !== sourceText
    ) {
      return [atom];
    }

    const lastIndex = split.lines.length - 1;
    return split.lines.map((text, index) => ({
      ...atom,
      id: `${atom.id}::line-${index}`,
      spaceBefore: index === 0 ? atom.spaceBefore : 0,
      breakBefore: index === 0 ? atom.breakBefore : false,
      keepWithNext:
        index === 0 || index === lastIndex - 1 || (index === lastIndex && atom.keepWithNext),
      render: fragmentRender(atom.render, text, index > 0),
    }));
  });
}

function fragmentRender(render: AtomRender, text: string, continuation: boolean): AtomRender {
  switch (render.type) {
    case "paragraph":
      return { ...render, text };
    case "timelineBullet":
    case "bullet":
      return { ...render, text, continuation };
    default:
      return render;
  }
}

const HEADER_ATOM_ID = "__header";
const PORTRAIT_ATOM_ID = "__portrait";
const CONTACTS_ATOM_ID = "__contacts";

/**
 * Portre başlıktan çıkıp yan sütuna taşınıyor mu? Tek sütunlu düzende yan sütun
 * yoktur; görsel yüklenmemişse de taşınacak bir şey yoktur ve portre başlıkta
 * kalır. Atom üretimi ile başlık çizimi aynı yanıtı kullanır.
 */
export function portraitInSideColumn(document: Pick<ResumeDocument, "header" | "page">) {
  return (
    document.page.columns === 2 &&
    document.header.photo?.position === "side" &&
    hasPortrait(document.header.photo)
  );
}

export function buildAtoms(document: ResumeDocument): LayoutAtom[] {
  // Başlık geniş sütuna alındığında tam genişlik akışı boş kalır; yan sütun da
  // sayfanın tepesinden başlar ve renkli şerit kâğıdın üstünden inebilir.
  const headerColumn: ColumnSlot =
    document.page.columns === 2
      ? document.header.column === "side-if-no-photo"
        ? portraitInSideColumn(document)
          ? "main"
          : "side"
        : document.header.column
      : "full";
  const atoms: LayoutAtom[] = [
    {
      id: HEADER_ATOM_ID,
      blockId: HEADER_ATOM_ID,
      column: headerColumn,
      spaceBefore: 0,
      keepWithNext: true,
      breakBefore: false,
      fontSize: document.theme.baseFontSize,
      headingSize: document.theme.baseFontSize * document.theme.headingScale,
      render: { type: "header" },
    },
  ];

  /*
   * Yan sütuna alınan portre kendi atomudur ve o sütunun ilk atomu olarak
   * eklenir: şeridin tepesinde duran portre yerleşimi böyle kurulur. Başlığın
   * içinde kalsaydı sütunun genişliğiyle değil başlığınkiyle ölçülürdü.
   */
  if (portraitInSideColumn(document)) {
    atoms.push({
      id: PORTRAIT_ATOM_ID,
      blockId: HEADER_ATOM_ID,
      column: "side",
      spaceBefore: 0,
      keepWithNext: true,
      breakBefore: false,
      fontSize: document.theme.baseFontSize,
      headingSize: document.theme.baseFontSize * document.theme.headingScale,
      render: { type: "portrait" },
    });
    atoms.push({
      id: CONTACTS_ATOM_ID,
      blockId: HEADER_ATOM_ID,
      column: "side",
      spaceBefore: 0,
      keepWithNext: true,
      breakBefore: false,
      fontSize: document.theme.baseFontSize,
      headingSize: document.theme.baseFontSize * document.theme.headingScale,
      render: { type: "contacts" },
    });
  }

  for (const block of document.blocks) {
    if (!block.visible) continue;
    atoms.push(...blockAtoms(block, document));
  }
  return atoms;
}

function blockAtoms(block: ResumeBlock, document: ResumeDocument): LayoutAtom[] {
  const { theme, page } = document;
  // Tek sütunlu düzende sütun ataması yok sayılır; her blok tam genişlikte akar.
  const column: ColumnSlot = page.columns === 1 ? "full" : block.column;
  const sectionGap = block.style.spaceBefore ?? theme.sectionGap;
  const itemGap = block.style.itemGap ?? theme.itemGap;
  const showHeading = block.style.headingVisible !== false && block.title.trim().length > 0;
  const fontSize = theme.baseFontSize + (block.style.fontSizeDelta ?? 0);
  const headingSize = fontSize * theme.headingScale;

  const result: LayoutAtom[] = [];
  const push = (
    suffix: string,
    render: AtomRender,
    options: { spaceBefore?: number; keepWithNext?: boolean } = {},
  ) => {
    result.push({
      id: `${block.id}:${suffix}`,
      blockId: block.id,
      column,
      spaceBefore: options.spaceBefore ?? itemGap,
      keepWithNext: options.keepWithNext ?? false,
      breakBefore: false,
      fontSize,
      headingSize,
      render,
    });
  };

  /*
   * Başlık ile gövdenin ilk satırı arasındaki nefes payı. Sıfırken metin başlığa
   * yapışıyor ve bölüm sınırı okunmuyordu.
   *
   * Bu pay bölüm boşluğuna eklenmez, onun içinden alınır: eklenseydi her başlık
   * belgeyi biraz uzatır ve sınırdaki şablonlar ikinci sayfaya taşardı. Böylece
   * bölüm sonu ile gövde başlangıcı arasındaki toplam yükseklik değişmez; boşluk
   * yalnızca başlığın üstünden altına aktarılır. Başlık gövdesine hâlâ önceki
   * bölüme olduğundan çok daha yakın durur, yani gruplama bozulmaz.
   */
  const headingGap = Math.min(itemGap * 0.5, sectionGap * 0.4);

  if (showHeading) {
    push("heading", { type: "blockHeading", title: block.title, icon: block.style.headingIcon }, {
      spaceBefore: sectionGap - headingGap,
      keepWithNext: true,
    });
  }

  const content = block.content;
  let firstBody = true;
  /** Gövdenin ilk atomu başlığın altına oturur; başlık yoksa bölüm boşluğunu üstlenir. */
  const bodySpace = () => {
    const space = firstBody ? (showHeading ? headingGap : sectionGap) : itemGap;
    firstBody = false;
    return space;
  };

  switch (content.kind) {
    case "text": {
      const paragraphs = content.text.split(/\n{2,}/).flatMap((part) => {
        const trimmed = part.trim();
        return trimmed ? [trimmed] : [];
      });
      paragraphs.forEach((text, index) => {
        push(`p${index}`, { type: "paragraph", text }, { spaceBefore: bodySpace() });
      });
      break;
    }
    case "timeline": {
      content.items.forEach((item) => {
        // Tamamen boş bir kayıt (yeni eklenmiş ama doldurulmamış) kâğıda düşmez.
        const filled =
          item.title.trim() ||
          item.organization.trim() ||
          item.location.trim() ||
          item.startDate.trim() ||
          item.endDate.trim() ||
          item.description.trim() ||
          item.highlights.some((line) => line.trim());
        if (!filled) return;

        const hasHighlights = item.highlights.some((line) => line.trim().length > 0);
        push(
          `${item.id}:head`,
          { type: "timelineHead", item, entryOrder: block.style.entryOrder },
          { spaceBefore: bodySpace(), keepWithNext: hasHighlights || Boolean(item.description.trim()) },
        );
        if (item.description.trim()) {
          push(
            `${item.id}:desc`,
            { type: "paragraph", text: item.description.trim() },
            { spaceBefore: 0, keepWithNext: hasHighlights },
          );
        }
        item.highlights.forEach((text, index) => {
          if (!text.trim()) return;
          push(
            `${item.id}:h${index}`,
            { type: "timelineBullet", text: text.trim(), itemId: item.id },
            { spaceBefore: 0 },
          );
        });
      });
      break;
    }
    case "tags": {
      content.groups.forEach((group) => {
        if (!group.label.trim() && group.tags.length === 0) return;
        push(
          group.id,
          { type: "tagGroup", group, style: block.style.tagStyle, columns: block.style.columns },
          { spaceBefore: bodySpace() },
        );
      });
      break;
    }
    case "pairs": {
      const filled = content.pairs.filter((pair) => pair.name.trim() || pair.detail.trim());
      const columns = block.style.columns === 2 || block.style.columns === 3
        ? block.style.columns
        : 1;
      if (columns === 2 || columns === 3) {
        for (let index = 0; index < filled.length; index += columns) {
          const items = filled.slice(index, index + columns);
          push(
            `pair-row-${index / columns}`,
            { type: "pairRow", items, columns, style: block.style.pairStyle },
            { spaceBefore: bodySpace() },
          );
        }
      } else {
        filled.forEach((pair) => {
          push(pair.id, { type: "pair", pair, style: block.style.pairStyle }, { spaceBefore: bodySpace() });
        });
      }
      break;
    }
    case "bullets": {
      content.bullets.forEach((bullet) => {
        if (!bullet.text.trim()) return;
        push(bullet.id, { type: "bullet", text: bullet.text.trim() }, { spaceBefore: bodySpace() });
      });
      break;
    }
    case "achievements": {
      /*
       * Kartlar satır satır atomlaşır: bir satır bölünemez ama satırlar sayfaya
       * ayrı ayrı dağılabilir. Kart başına atom üretmek yan yana dizilimi
       * bozardı, blok başına tek atom üretmek ise uzun bir bloğu hiç
       * bölünemez hâle getirip sayfa taşmasına yol açardı.
       */
      const filled = content.items.filter((item) => item.title.trim() || item.text.trim());
      // Yan sütun dar olduğu için ızgara oraya taşınırsa tek sütuna iner.
      const columns = column === "side" ? 1 : block.style.columns ?? content.columns;
      for (let index = 0; index < filled.length; index += columns) {
        const row = filled.slice(index, index + columns);
        push(
          `row-${index}`,
          { type: "achievementRow", items: row, columns },
          { spaceBefore: bodySpace() },
        );
      }
      break;
    }
  }

  /**
   * Gövdesi tamamen boş bir blok kâğıda hiç düşmez. Şablon iskeletleri doldurulmayı
   * bekleyen bölümler önerir; bunlar editörde durmaya devam eder ama yalnız başına
   * bir başlık ne belgede iyi görünür ne de ATS tarafında anlamlı okunur.
   */
  const hasBody = result.some((atom) => atom.render.type !== "blockHeading");
  if (!hasBody) return [];

  if (result.length > 0 && block.style.pageBreakBefore) {
    result[0].breakBefore = true;
  }
  return result;
}
