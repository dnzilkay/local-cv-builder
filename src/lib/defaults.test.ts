import { describe, expect, it } from "vitest";
import { createDocumentVariant, createSampleDocument } from "@/lib/defaults";

describe("document variants", () => {
  it("creates an independent copy targeted to a job posting", () => {
    const source = createSampleDocument("tr");
    const variant = createDocumentVariant(source, {
      title: "Backend CV — Acme",
      targetRole: "Backend Engineer",
      jobDescription: "Kubernetes ve PostgreSQL deneyimi",
    });

    expect(variant).toMatchObject({
      title: "Backend CV — Acme",
      targetRole: "Backend Engineer",
      jobDescription: "Kubernetes ve PostgreSQL deneyimi",
    });
    expect(variant.id).not.toBe(source.id);
    expect(variant.blocks.map((block) => block.id)).not.toEqual(source.blocks.map((block) => block.id));

    variant.blocks[0].visible = false;
    expect(source.blocks[0].visible).toBe(true);
    expect(source.targetRole).toBe("Yazılım Mühendisi");
    expect(source.jobDescription).toBe("");
  });
});
