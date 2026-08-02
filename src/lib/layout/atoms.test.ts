import { describe, expect, it } from "vitest";
import { createBlock } from "@/lib/blocks";
import { createBlankDocument, createSampleDocument } from "@/lib/defaults";
import { buildAtoms } from "@/lib/layout/atoms";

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

  it("başlık atomu her zaman ilk sırada ve tam genişlikte", () => {
    const document = createSampleDocument("tr");
    document.page = { ...document.page, columns: 2 };
    document.blocks = document.blocks.map((block) => ({ ...block, column: "side" as const }));
    const atoms = buildAtoms(document);
    expect(atoms[0].render.type).toBe("header");
    expect(atoms[0].column).toBe("full");
  });

  it("tek sütunlu düzende sütun atamaları yok sayılır", () => {
    const document = createSampleDocument("tr");
    document.blocks = document.blocks.map((block) => ({ ...block, column: "side" as const }));
    expect(buildAtoms(document).every((atom) => atom.column === "full")).toBe(true);
  });
});
