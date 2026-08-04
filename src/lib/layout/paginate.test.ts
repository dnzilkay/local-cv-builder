import { describe, expect, it } from "vitest";
import type { LayoutAtom } from "@/lib/layout/atoms";
import { fullWidthFlowHeight, fullWidthHeaderHeight, paginate } from "@/lib/layout/paginate";

function atom(
  id: string,
  options: Partial<Omit<LayoutAtom, "id" | "render">> = {},
): LayoutAtom {
  return {
    id,
    blockId: options.blockId ?? id.split(":")[0],
    column: options.column ?? "full",
    spaceBefore: options.spaceBefore ?? 0,
    keepWithNext: options.keepWithNext ?? false,
    breakBefore: options.breakBefore ?? false,
    fontSize: options.fontSize ?? 10,
    headingSize: options.headingSize ?? 12,
    render: { type: "paragraph", text: id },
  };
}

const heights = (entries: Record<string, number>) => new Map(Object.entries(entries));

describe("paginate", () => {
  it("sığan içeriği tek sayfada tutar", () => {
    const atoms = [atom("a"), atom("b", { spaceBefore: 10 })];
    const result = paginate({
      atoms,
      heights: heights({ a: 100, b: 100 }),
      contentHeight: 400,
      columns: 1,
    });
    expect(result.pageCount).toBe(1);
    expect(result.pages[0].columns[0].atoms.map((item) => item.y)).toEqual([0, 110]);
    expect(result.remainingOnLastPage).toBe(190);
    expect(result.firstOverflowAtomId).toBeNull();
    expect(result.outOfBoundsAtomIds).toEqual([]);
  });

  it("taşan atomu sonraki sayfaya taşır ve sayfa başındaki boşluğu düşürür", () => {
    const atoms = [atom("a"), atom("b", { spaceBefore: 20 }), atom("c", { spaceBefore: 20 })];
    const result = paginate({
      atoms,
      heights: heights({ a: 200, b: 150, c: 150 }),
      contentHeight: 400,
      columns: 1,
    });
    expect(result.pageCount).toBe(2);
    expect(result.pages[0].columns[0].atoms.map((item) => item.atom.id)).toEqual(["a", "b"]);
    // Sayfa başına gelen atomun üst boşluğu uygulanmaz.
    expect(result.pages[1].columns[0].atoms[0].y).toBe(0);
    expect(result.firstOverflowAtomId).toBe("c");
  });

  it("keepWithNext zincirini bölmeden birlikte taşır", () => {
    const atoms = [
      atom("filler"),
      atom("heading", { spaceBefore: 12, keepWithNext: true }),
      atom("item", { keepWithNext: true }),
      atom("bullet"),
    ];
    const result = paginate({
      atoms,
      heights: heights({ filler: 300, heading: 20, item: 20, bullet: 20 }),
      contentHeight: 350,
      columns: 1,
    });
    expect(result.pageCount).toBe(2);
    expect(result.pages[0].columns[0].atoms.map((item) => item.atom.id)).toEqual(["filler"]);
    expect(result.pages[1].columns[0].atoms.map((item) => item.atom.id)).toEqual([
      "heading",
      "item",
      "bullet",
    ]);
  });

  it("sayfadan uzun grubu olduğu yerde bölerek sonsuz taşımayı önler", () => {
    const atoms = [atom("head", { keepWithNext: true }), atom("body")];
    const result = paginate({
      atoms,
      heights: heights({ head: 300, body: 300 }),
      contentHeight: 400,
      columns: 1,
    });
    expect(result.pageCount).toBe(2);
    expect(result.pages[0].columns[0].atoms.map((item) => item.atom.id)).toEqual(["head"]);
    expect(result.pages[1].columns[0].atoms.map((item) => item.atom.id)).toEqual(["body"]);
  });

  it("tek başına sayfadan uzun atomu PDF kırpılma riski olarak raporlar", () => {
    const result = paginate({
      atoms: [atom("long")],
      heights: heights({ long: 500 }),
      contentHeight: 400,
      columns: 1,
    });

    expect(result.pageCount).toBe(1);
    expect(result.firstOverflowAtomId).toBeNull();
    expect(result.outOfBoundsAtomIds).toEqual(["long"]);
  });

  it("uzun keepWithNext zincirinde sonraki sayfayı aşan atomu raporlar", () => {
    const result = paginate({
      atoms: [atom("head", { keepWithNext: true }), atom("body")],
      heights: heights({ head: 30, body: 500 }),
      contentHeight: 400,
      columns: 1,
    });

    expect(result.pages[1].columns[0].atoms[0].atom.id).toBe("body");
    expect(result.outOfBoundsAtomIds).toEqual(["body"]);
  });

  it("sayfa sonu isteğini uygular", () => {
    const atoms = [atom("a"), atom("b", { breakBefore: true })];
    const result = paginate({
      atoms,
      heights: heights({ a: 50, b: 50 }),
      contentHeight: 400,
      columns: 1,
    });
    expect(result.pageCount).toBe(2);
  });

  it("iki sütunlu düzende sütunları tam genişlikteki bloğun altından paralel akıtır", () => {
    const atoms = [
      atom("full", { column: "full" }),
      atom("m1", { column: "main" }),
      atom("m2", { column: "main", spaceBefore: 10 }),
      atom("s1", { column: "side" }),
    ];
    const result = paginate({
      atoms,
      heights: heights({ full: 100, m1: 200, m2: 200, s1: 150 }),
      contentHeight: 400,
      columns: 2,
    });
    expect(result.pageCount).toBe(2);
    const firstPage = result.pages[0];
    expect(firstPage.columns.map((column) => column.slot)).toEqual(["full", "main", "side"]);
    // Sütunlar tam genişlikteki bloğun bittiği y konumundan başlar.
    expect(firstPage.columns[1].atoms[0].y).toBe(100);
    expect(firstPage.columns[2].atoms[0].y).toBe(100);
    expect(result.pages[1].columns[0].atoms.map((item) => item.atom.id)).toEqual(["m2"]);
  });

  it("tek sütun modunda sütun atamalarını yok sayar", () => {
    const atoms = [atom("a", { column: "full" }), atom("b", { column: "side" })];
    const result = paginate({
      atoms,
      heights: heights({ a: 50, b: 50 }),
      contentHeight: 400,
      columns: 1,
    });
    // side atomu tek sütunda akışa dahil edilmez; atom üretimi zaten hepsini full yapar.
    expect(result.pages[0].columns).toHaveLength(1);
    expect(result.pages[0].columns[0].atoms.map((item) => item.atom.id)).toEqual(["a"]);
  });

  it("ölçülmemiş atomları raporlar", () => {
    const result = paginate({
      atoms: [atom("a"), atom("b")],
      heights: heights({ a: 50 }),
      contentHeight: 400,
      columns: 1,
    });
    expect(result.unmeasuredAtomIds).toEqual(["b"]);
  });
});

describe("arka plan katmanlarının başlangıcı", () => {
  const layoutOf = (atoms: LayoutAtom[], entries: Record<string, number>) =>
    paginate({ atoms, heights: heights(entries), contentHeight: 400, columns: 2 });

  it("tam genişlik akışının yüksekliği şeridin nereden başlayacağını verir", () => {
    // Şerit yalnızca başlığın değil, üstte kalan her şeyin altından başlamalı:
    // tam genişlikte bırakılmış bir blok da şeridin altına girip okunmaz olurdu.
    const layout = layoutOf(
      [atom("head"), atom("wide", { spaceBefore: 10 }), atom("m", { column: "main" })],
      { head: 60, wide: 40, m: 100 },
    );
    expect(fullWidthFlowHeight(layout)).toBe(110);
  });

  it("tam genişlikte içerik yoksa şerit kâğıdın tepesinden iner", () => {
    const layout = layoutOf([atom("m", { column: "main" }), atom("s", { column: "side" })], {
      m: 100,
      s: 80,
    });
    expect(fullWidthFlowHeight(layout)).toBeNull();
    expect(fullWidthHeaderHeight(layout)).toBeNull();
  });
});
