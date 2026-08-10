import { describe, expect, it } from "vitest";
import { createBlock } from "@/lib/blocks";
import { createBlankDocument, createSampleDocument } from "@/lib/defaults";
import { buildAtoms, sameLayoutAtom, splitAtomsAtMeasuredLines } from "@/lib/layout/atoms";

/** Şema geçerli bir veri URL'i beklediği için testlerde en kısa geçerli değer kullanılır. */
const PORTRAIT_DATA_URL = "data:image/jpeg;base64,AAAA";

describe("buildAtoms", () => {
  it("gövdesi boş bir bölümü kâğıda hiç koymaz", () => {
    const document = createBlankDocument("tr");
    document.blocks = [createBlock("timeline", "Sertifikalar")];
    const atoms = buildAtoms(document);
    // Yalnızca başlık atomu üretilmemeli; geriye sadece belge başlığı kalır.
    expect(atoms.filter((atom) => atom.render.type === "blockHeading")).toHaveLength(0);
  });

  it("içeriği olan bölümün başlığını üretir", () => {
    const document = createBlankDocument("tr");
    const block = createBlock("text", "Özet");
    block.content = { kind: "text", text: "Bir cümle." };
    document.blocks = [block];

    const atoms = buildAtoms(document);
    expect(atoms.some((atom) => atom.render.type === "blockHeading")).toBe(true);
    expect(atoms.some((atom) => atom.render.type === "paragraph")).toBe(true);
  });

  it("gizli bölümleri atlar", () => {
    const document = createSampleDocument("tr");
    const before = buildAtoms(document).length;
    document.blocks[1].visible = false;
    expect(buildAtoms(document).length).toBeLessThan(before);
  });

  it("başlık atomu ilk sırada ve varsayılan olarak tam genişlikte", () => {
    const document = createSampleDocument("tr");
    document.page = { ...document.page, columns: 2 };
    document.blocks = document.blocks.map((block) => ({ ...block, column: "side" as const }));
    const atoms = buildAtoms(document);
    expect(atoms[0].render.type).toBe("header");
    expect(atoms[0].column).toBe("full");
  });

  it("başlık geniş sütuna alınabilir", () => {
    // Şeridin kâğıdın tepesinden inebilmesi buna bağlı: başlık tam genişlikte
    // kaldığı sürece şerit onun altından başlamak zorundadır.
    const document = createSampleDocument("tr");
    document.page = { ...document.page, columns: 2 };
    document.header = { ...document.header, column: "main" };
    document.blocks = document.blocks.map((block) => ({ ...block, column: "main" as const }));

    const atoms = buildAtoms(document);
    expect(atoms[0].render.type).toBe("header");
    expect(atoms[0].column).toBe("main");
    expect(atoms.some((atom) => atom.column === "full")).toBe(false);
  });

  it("başlık yan sütuna alınabilir", () => {
    const document = createSampleDocument("tr");
    document.page = { ...document.page, columns: 2 };
    document.header = { ...document.header, column: "side" };
    document.blocks = document.blocks.map((block) => ({ ...block, column: "main" as const }));

    const atoms = buildAtoms(document);
    expect(atoms[0].render.type).toBe("header");
    expect(atoms[0].column).toBe("side");
    expect(atoms.some((atom) => atom.column === "full")).toBe(false);
  });

  it("tek sütunlu düzende başlığın sütun tercihi yok sayılır", () => {
    const document = createSampleDocument("tr");
    document.header = { ...document.header, column: "main" };
    expect(buildAtoms(document)[0].column).toBe("full");
  });

  it("tek sütunlu düzende sütun atamaları yok sayılır", () => {
    const document = createSampleDocument("tr");
    document.blocks = document.blocks.map((block) => ({ ...block, column: "side" as const }));
    expect(buildAtoms(document).every((atom) => atom.column === "full")).toBe(true);
  });

  it("iki sütun seçilen seviye kayıtlarını ikişerli satır atomlarına dönüştürür", () => {
    const document = createBlankDocument("tr");
    const block = createBlock("pairs", "Yetkinlikler");
    block.style = { columns: 2 };
    block.content = {
      kind: "pairs",
      pairs: [
        { id: "p1", name: "Ürün stratejisi", detail: "5/5", meta: "", url: "" },
        { id: "p2", name: "Veri analizi", detail: "4/5", meta: "", url: "" },
        { id: "p3", name: "Sunum", detail: "5/5", meta: "", url: "" },
      ],
    };
    document.blocks = [block];

    const rows = buildAtoms(document).filter((atom) => atom.render.type === "pairRow");
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.render.type === "pairRow" ? row.render.items.length : 0)).toEqual([2, 1]);
  });

  it("üç sütun seçilen çift kayıtlarını üçerli satır atomlarına dönüştürür", () => {
    const document = createBlankDocument("tr");
    const block = createBlock("pairs", "Diller");
    block.style = { columns: 3, pairStyle: "stacked" };
    block.content = {
      kind: "pairs",
      pairs: [
        { id: "l1", name: "Türkçe", detail: "Ana dil", meta: "", url: "" },
        { id: "l2", name: "İngilizce", detail: "İleri", meta: "", url: "" },
        { id: "l3", name: "Almanca", detail: "Başlangıç", meta: "", url: "" },
      ],
    };
    document.blocks = [block];

    const row = buildAtoms(document).find((atom) => atom.render.type === "pairRow");
    expect(row?.render).toMatchObject({ type: "pairRow", columns: 3, style: "stacked" });
  });

  it("yan sütuna alınan portre o sütunun ilk atomudur", () => {
    const document = createSampleDocument("tr");
    document.page = { ...document.page, columns: 2 };
    document.header = {
      ...document.header,
      photo: { dataUrl: PORTRAIT_DATA_URL, shape: "circle", size: 30, position: "side" },
    };

    const atoms = buildAtoms(document);
    const sideAtoms = atoms.filter((atom) => atom.column === "side");
    expect(sideAtoms[0].render.type).toBe("portrait");
  });

  it("yan sütun başlığında iletişimi portreden sonra akıtır", () => {
    const document = createSampleDocument("tr");
    document.page = { ...document.page, columns: 2 };
    document.header = {
      ...document.header,
      column: "side",
      photo: { dataUrl: PORTRAIT_DATA_URL, shape: "portrait", size: 30, position: "side" },
    };

    const sideAtoms = buildAtoms(document).filter((atom) => atom.column === "side");
    expect(sideAtoms.slice(0, 3).map((atom) => atom.render.type)).toEqual(["header", "portrait", "contacts"]);
  });

  it("portre yalnızca taşınabildiğinde ayrı atom olur", () => {
    const document = createSampleDocument("tr");
    const photo = { dataUrl: PORTRAIT_DATA_URL, shape: "circle" as const, size: 30, position: "side" as const };

    // Tek sütunlu düzende taşınacak bir yan sütun yok; portre başlıkta kalır.
    document.header = { ...document.header, photo };
    expect(buildAtoms(document).some((atom) => atom.render.type === "portrait")).toBe(false);

    // Görsel yüklenmemişse taşınacak bir şey de yok.
    document.page = { ...document.page, columns: 2 };
    document.header = { ...document.header, photo: { ...photo, dataUrl: null } };
    expect(buildAtoms(document).some((atom) => atom.render.type === "portrait")).toBe(false);
  });

  it("yeniden üretilen ama değişmeyen atomları ölçüm için eşit kabul eder", () => {
    const document = createSampleDocument("tr");
    const first = buildAtoms(document);
    const second = buildAtoms({ ...document, jobDescription: "Yalnızca ATS alanı değişti." });

    expect(first.every((atom, index) => atom !== second[index])).toBe(true);
    expect(first.every((atom, index) => sameLayoutAtom(atom, second[index]))).toBe(true);
  });

  it("yalnızca metni değişen paragraf atomunu farklı kabul eder", () => {
    const document = createSampleDocument("tr");
    const summary = document.blocks.find((block) => block.content.kind === "text");
    if (!summary || summary.content.kind !== "text") throw new Error("Özet bulunamadı.");
    const summaryContent = summary.content;
    const first = buildAtoms(document);
    const changed = {
      ...document,
      blocks: document.blocks.map((block) =>
        block.id === summary.id
          ? { ...block, content: { ...summaryContent, text: `${summaryContent.text} Yeni cümle.` } }
          : block,
      ),
    };
    const second = new Map(buildAtoms(changed).map((atom) => [atom.id, atom]));
    const changedIds = first
      .filter((atom) => {
        const next = second.get(atom.id);
        return !next || !sameLayoutAtom(atom, next);
      })
      .map((atom) => atom.id);

    expect(changedIds).toEqual([`${summary.id}:p0`]);
  });

  it("ölçülen paragraf satırlarını sırasını ve boşluklarını koruyarak atomlara böler", () => {
    const document = createBlankDocument("tr");
    const block = createBlock("text", "Özet");
    block.content = { kind: "text", text: "Bir iki üç dört beş." };
    document.blocks = [block];
    const atoms = buildAtoms(document);
    const paragraph = atoms.find((atom) => atom.render.type === "paragraph");
    if (!paragraph || paragraph.render.type !== "paragraph") throw new Error("Paragraf bulunamadı.");
    const lines = ["Bir ", "iki ", "üç ", "dört ", "beş."];

    const split = splitAtomsAtMeasuredLines(
      atoms,
      new Map([[paragraph.id, { sourceText: paragraph.render.text, lines }]]),
    ).filter((atom) => atom.blockId === block.id && atom.render.type === "paragraph");

    expect(split.map((atom) => atom.id)).toEqual(lines.map((_, index) => `${paragraph.id}::line-${index}`));
    expect(split.map((atom) => atom.render.type === "paragraph" ? atom.render.text : "").join("")).toBe(
      paragraph.render.text,
    );
    expect(split.map((atom) => atom.spaceBefore)).toEqual([paragraph.spaceBefore, 0, 0, 0, 0]);
    expect(split.map((atom) => atom.keepWithNext)).toEqual([true, false, false, true, false]);
  });

  it("bölünen maddede işareti yalnızca ilk satırda bırakır", () => {
    const document = createBlankDocument("tr");
    const block = createBlock("bullets", "Maddeler");
    block.content = { kind: "bullets", bullets: [{ id: "bullet-1", text: "İlk satır devamı" }] };
    document.blocks = [block];
    const atoms = buildAtoms(document);
    const bullet = atoms.find((atom) => atom.render.type === "bullet");
    if (!bullet || bullet.render.type !== "bullet") throw new Error("Madde bulunamadı.");

    const split = splitAtomsAtMeasuredLines(
      atoms,
      new Map([[bullet.id, { sourceText: bullet.render.text, lines: ["İlk satır ", "devamı"] }]]),
    ).filter((atom) => atom.render.type === "bullet");

    expect(split.map((atom) => atom.render.type === "bullet" && Boolean(atom.render.continuation))).toEqual([
      false,
      true,
    ]);
  });
});
