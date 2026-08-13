import { describe, expect, it } from "vitest";
import {
  createDocumentVariant,
  createSampleDocument,
  documentToProfile,
  profileToDocument,
} from "@/lib/defaults";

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
    expect(source.targetRole).toBe("Yazılım Geliştirici");
    expect(source.jobDescription).toBe("");
  });
});

describe("profiles", () => {
  it("turns a document into an independent profile", () => {
    const source = createSampleDocument("tr");
    const profile = documentToProfile(source, "  Yazılım  ");

    expect(profile.name).toBe("Yazılım");
    expect(profile.id).not.toBe(source.id);
    expect(profile.document.id).not.toBe(source.id);
    expect(profile.document.blocks.map((block) => block.id)).not.toEqual(
      source.blocks.map((block) => block.id),
    );

    profile.document.blocks[0].visible = false;
    expect(source.blocks[0].visible).toBe(true);
  });

  it("falls back to the document title when no name is given", () => {
    const source = createSampleDocument("en");
    expect(documentToProfile(source, "   ").name).toBe(source.title);
  });

  it("creates a new document from a profile without a copy suffix", () => {
    const profile = documentToProfile(createSampleDocument("tr"), "Yazılım");
    const document = profileToDocument(profile);

    expect(document.title).toBe(profile.document.title);
    expect(document.id).not.toBe(profile.document.id);
    expect(document.blocks.map((block) => block.id)).not.toEqual(
      profile.document.blocks.map((block) => block.id),
    );

    document.blocks[0].visible = false;
    expect(profile.document.blocks[0].visible).toBe(true);
  });
});
