import { describe, expect, it } from "vitest";
import { createSampleDocument } from "@/lib/defaults";
import { exportResumeBackup, importResumeBackup } from "@/lib/backup";

describe("JSON CV yedeği", () => {
  it("belgeleri içerik kaybetmeden ve yeni kimlikle geri yükler", () => {
    const source = createSampleDocument("tr");
    const [restored] = importResumeBackup(exportResumeBackup([source]));

    expect(restored.id).not.toBe(source.id);
    expect(restored.title).toBe(source.title);
    expect(restored.header).toEqual(source.header);
    expect(restored.blocks).toEqual(source.blocks);
    expect(restored.theme).toEqual(source.theme);
    expect(restored.page).toEqual(source.page);
  });

  it("birden fazla belgeyi aynı yedekte taşır", () => {
    const documents = [createSampleDocument("tr"), createSampleDocument("en")];
    const restored = importResumeBackup(exportResumeBackup(documents));
    expect(restored.map((document) => document.locale)).toEqual(["tr", "en"]);
    expect(new Set(restored.map((document) => document.id)).size).toBe(2);
  });

  it("bozuk JSON, bilinmeyen biçim ve geçersiz belgeyi reddeder", () => {
    expect(() => importResumeBackup(new TextEncoder().encode("{"))).toThrow("geçerli JSON değil");
    expect(() =>
      importResumeBackup(new TextEncoder().encode(JSON.stringify({ format: "başka", version: 1, documents: [] }))),
    ).toThrow("Desteklenmeyen");
    expect(() =>
      importResumeBackup(
        new TextEncoder().encode(
          JSON.stringify({ format: "local-cv-json-backup", version: 1, documents: [{ id: "" }] }),
        ),
      ),
    ).toThrow("1. CV doğrulanamadı");
  });
});
