import type { ColumnSlot } from "@/types/resume";
import type { LayoutAtom } from "@/lib/layout/atoms";

export type PlacedAtom = {
  atom: LayoutAtom;
  /** Sütunun üst kenarına göre konum (pt). */
  y: number;
  height: number;
};

export type PlacedColumn = {
  slot: ColumnSlot;
  atoms: PlacedAtom[];
  usedHeight: number;
};

export type LayoutPage = {
  index: number;
  columns: PlacedColumn[];
};

export type PaginationResult = {
  pages: LayoutPage[];
  pageCount: number;
  /** Son sayfada kalan boş yükseklik (pt); negatif olmaz. */
  remainingOnLastPage: number;
  /** Yeni bir sayfa açılmasına yol açan ilk atom; editörde işaretlemek için. */
  firstOverflowAtomId: string | null;
  /** Ölçüsü bulunamayan atomlar; ölçüm turu tamamlanmadan doğru sonuç beklenmez. */
  unmeasuredAtomIds: string[];
  /** Sayfa içerik alanının alt sınırını aşan atomlar; PDF'de kırpılma riski taşır. */
  outOfBoundsAtomIds: string[];
};

export type PaginateInput = {
  atoms: LayoutAtom[];
  heights: ReadonlyMap<string, number>;
  contentHeight: number;
  columns: 1 | 2;
};

/**
 * Tam genişlikte akan başlığın yüksekliği; başlık bir sütunun içine alınmışsa
 * `null`. Üst renkli bant yalnızca başlığın arkasına çizildiği için bandın
 * ölçüsü budur, sütunların değil.
 */
export function fullWidthHeaderHeight(layout: PaginationResult): number | null {
  const placed = layout.pages[0]?.columns
    .flatMap((column) => column.atoms)
    .find((item) => item.atom.render.type === "header");
  return placed && placed.atom.column === "full" ? placed.height : null;
}

/**
 * İlk sayfada tam genişlikte akan içeriğin toplam yüksekliği; öyle bir içerik
 * yoksa `null`. Yan şerit buna bakar: şerit, sütunların üstünde kalan her şeyin
 * altından başlamalıdır. Yalnızca başlığa bakmak yetmez — kullanıcı bir bloğu
 * da tam genişlikte bırakabilir ve şerit o metnin altına girip onu okunmaz
 * kılardı. Önizleme ile PDF aynı yanıtı kullandığı için ikisi ayrışmaz.
 */
export function fullWidthFlowHeight(layout: PaginationResult): number | null {
  const column = layout.pages[0]?.columns.find((item) => item.slot === "full");
  return column ? column.usedHeight : null;
}

/** keepWithNext zincirini tek parça hâline getirir. */
function groupAtoms(atoms: LayoutAtom[]): LayoutAtom[][] {
  const groups: LayoutAtom[][] = [];
  for (let index = 0; index < atoms.length; index += 1) {
    const group = [atoms[index]];
    while (group[group.length - 1].keepWithNext && index + 1 < atoms.length) {
      index += 1;
      group.push(atoms[index]);
    }
    groups.push(group);
  }
  return groups;
}

type FlowState = {
  pageIndex: number;
  y: number;
  placed: Map<number, PlacedAtom[]>;
  firstOverflowAtomId: string | null;
};

function flow(
  atoms: LayoutAtom[],
  heights: ReadonlyMap<string, number>,
  contentHeight: number,
  start: { pageIndex: number; y: number },
): FlowState {
  const state: FlowState = {
    pageIndex: start.pageIndex,
    y: start.y,
    placed: new Map(),
    firstOverflowAtomId: null,
  };

  const heightOf = (atom: LayoutAtom) => heights.get(atom.id) ?? 0;
  const place = (atom: LayoutAtom, y: number, height: number) => {
    const list = state.placed.get(state.pageIndex) ?? [];
    list.push({ atom, y, height });
    state.placed.set(state.pageIndex, list);
  };

  for (const group of groupAtoms(atoms)) {
    const atTop = state.y === 0;
    const leadSpace = atTop ? 0 : group[0].spaceBefore;
    const groupHeight = group.reduce(
      (sum, atom, index) => sum + heightOf(atom) + (index === 0 ? 0 : atom.spaceBefore),
      0,
    );

    const needsBreak = group[0].breakBefore && !atTop;
    // Grup sayfa yüksekliğinden büyükse taşımanın faydası yok; olduğu yerde başlar.
    const fitsOnPage = groupHeight <= contentHeight;
    const overflows = state.y + leadSpace + groupHeight > contentHeight;

    if (needsBreak || (overflows && !atTop && fitsOnPage)) {
      state.pageIndex += 1;
      state.y = 0;
      state.firstOverflowAtomId ??= group[0].id;
    }

    let cursor = state.y + (state.y === 0 ? 0 : group[0].spaceBefore);
    group.forEach((atom, index) => {
      const height = heightOf(atom);
      if (index > 0) cursor += atom.spaceBefore;
      // Zincire sığmayan uzun grup, sayfayı aşan atomdan itibaren bölünür.
      if (index > 0 && cursor + height > contentHeight && cursor > 0) {
        state.pageIndex += 1;
        cursor = 0;
        state.firstOverflowAtomId ??= atom.id;
      }
      place(atom, cursor, height);
      cursor += height;
    });
    state.y = cursor;
  }

  return state;
}

export function paginate({ atoms, heights, contentHeight, columns }: PaginateInput): PaginationResult {
  const unmeasured = atoms.filter((atom) => !heights.has(atom.id)).map((atom) => atom.id);
  const safeHeight = Math.max(contentHeight, 1);

  const fullAtoms = atoms.filter((atom) => atom.column === "full");
  const mainAtoms = columns === 2 ? atoms.filter((atom) => atom.column === "main") : [];
  const sideAtoms = columns === 2 ? atoms.filter((atom) => atom.column === "side") : [];

  const fullFlow = flow(fullAtoms, heights, safeHeight, { pageIndex: 0, y: 0 });
  // Sütunlu bölüm, tam genişlikteki blokların bittiği noktadan devam eder.
  const columnStart = { pageIndex: fullFlow.pageIndex, y: fullFlow.y };
  const mainFlow = columns === 2 ? flow(mainAtoms, heights, safeHeight, columnStart) : null;
  const sideFlow = columns === 2 ? flow(sideAtoms, heights, safeHeight, columnStart) : null;

  const lastPageIndex = Math.max(
    fullFlow.pageIndex,
    mainFlow?.pageIndex ?? 0,
    sideFlow?.pageIndex ?? 0,
  );

  const pages: LayoutPage[] = [];
  for (let index = 0; index <= lastPageIndex; index += 1) {
    const columnsOnPage: PlacedColumn[] = [];
    const add = (slot: ColumnSlot, state: FlowState | null) => {
      const placed = state?.placed.get(index);
      if (!placed?.length) return;
      const usedHeight = placed.reduce((max, item) => Math.max(max, item.y + item.height), 0);
      columnsOnPage.push({ slot, atoms: placed, usedHeight });
    };
    add("full", fullFlow);
    add("main", mainFlow);
    add("side", sideFlow);
    pages.push({ index, columns: columnsOnPage });
  }

  const lastPage = pages[pages.length - 1];
  const usedOnLast = lastPage
    ? lastPage.columns.reduce((max, column) => Math.max(max, column.usedHeight), 0)
    : 0;
  const outOfBoundsAtomIds = Array.from(
    new Set(
      pages.flatMap((page) =>
        page.columns.flatMap((column) =>
          column.atoms
            .filter((item) => item.y + item.height > safeHeight + 0.05)
            .map((item) => item.atom.id),
        ),
      ),
    ),
  );

  return {
    pages,
    pageCount: pages.length,
    remainingOnLastPage: Math.max(0, safeHeight - usedOnLast),
    firstOverflowAtomId:
      fullFlow.firstOverflowAtomId ??
      mainFlow?.firstOverflowAtomId ??
      sideFlow?.firstOverflowAtomId ??
      null,
    unmeasuredAtomIds: unmeasured,
    outOfBoundsAtomIds,
  };
}
