import { describe, expect, it } from "vitest";
import { createBlankDocument, createSampleDocument } from "@/lib/defaults";
import { addKeywordToSkills, extractSkillSuggestions, keywordDisplayValue } from "@/lib/skills";

describe("ATS skill suggestions", () => {
  it("ilandan en fazla 12 tekrarsız ve özgün yazımlı öneri çıkarır", () => {
    const suggestions = extractSkillSuggestions(
      "TypeScript React ve Node.js deneyimi olan, SQL bilen ekip arkadaşı arıyoruz. TypeScript önemlidir.",
      "tr",
      ["React"],
    );

    expect(suggestions).toContain("TypeScript");
    expect(suggestions).toContain("Node.js");
    expect(suggestions).toContain("SQL");
    expect(suggestions).not.toContain("React");
    expect(suggestions).not.toContain("arıyoruz");
    expect(suggestions.length).toBeLessThanOrEqual(12);
  });

  it("preserves the keyword spelling from the job posting", () => {
    expect(keywordDisplayValue("React, TypeScript ve Kubernetes.", "kubernetes", "tr")).toBe("Kubernetes");
  });

  it("adds a keyword to a dedicated group without changing existing tags", () => {
    const document = createSampleDocument("tr");
    const updated = addKeywordToSkills(document, "Kubernetes");
    const skills = updated.blocks.find((block) => block.content.kind === "tags");

    expect(skills?.content.kind).toBe("tags");
    if (skills?.content.kind !== "tags") return;
    expect(skills.content.groups.flatMap((group) => group.tags)).toContain("TypeScript");
    expect(skills.content.groups.find((group) => group.label === "Anahtar Yetkinlikler")?.tags).toEqual([
      "Kubernetes",
    ]);
  });

  it("does not add the same keyword twice", () => {
    const document = addKeywordToSkills(createSampleDocument("en"), "Kubernetes");
    expect(addKeywordToSkills(document, "kubernetes")).toBe(document);
  });

  it("creates a visible skills block when the document has none", () => {
    const document = createBlankDocument("en");
    document.blocks = document.blocks.filter((block) => block.content.kind !== "tags");
    const updated = addKeywordToSkills(document, "Kubernetes");
    const skills = updated.blocks.at(-1);

    expect(skills).toMatchObject({ title: "Skills", visible: true });
    expect(skills?.content).toMatchObject({
      kind: "tags",
      groups: [{ label: "Core Skills", tags: ["Kubernetes"] }],
    });
  });
});
