import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearAllLocalData,
  deleteDocument,
  getDocument,
  listDocuments,
  saveDocument,
} from "@/lib/db";
import { createBlankDocument, createSampleDocument } from "@/lib/defaults";
import { SAFE_TEXT_MAX_LENGTH } from "@/lib/limits";

describe("yerel belge deposu", () => {
  beforeEach(async () => {
    await clearAllLocalData();
  });

  it("belgeyi kaydeder ve geri okur", async () => {
    const document = createSampleDocument("tr");
    await saveDocument(document);

    const restored = await getDocument(document.id);
    expect(restored?.id).toBe(document.id);
    expect(restored?.blocks).toHaveLength(document.blocks.length);
  });

  it("kayıt sırasında güncelleme zamanını tazeler", async () => {
    const document = createBlankDocument("tr");
    document.updatedAt = "2020-01-01T00:00:00.000Z";
    const saved = await saveDocument(document);
    expect(saved.updatedAt).not.toBe("2020-01-01T00:00:00.000Z");
  });

  it("şema sınırını aşan metni kaydetmez ve son geçerli sürümü korur", async () => {
    const document = createBlankDocument("tr");
    await saveDocument(document);
    const textBlock = document.blocks.find((block) => block.content.kind === "text");
    if (!textBlock || textBlock.content.kind !== "text") throw new Error("Metin bloğu bulunamadı.");
    textBlock.content.text = "x".repeat(SAFE_TEXT_MAX_LENGTH + 1);

    await expect(saveDocument(document)).rejects.toThrow("güvenli biçimde kaydedilemedi");
    const restored = await getDocument(document.id);
    const restoredText = restored?.blocks.find((block) => block.id === textBlock.id);
    expect(restoredText?.content.kind === "text" ? restoredText.content.text : null).toBe("");
  });

  it("listeyi en son güncellenen başta olacak şekilde döndürür", async () => {
    const first = await saveDocument(createBlankDocument("tr"));
    // Aynı milisaniyeye düşmemesi için araya bir tik konur.
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await saveDocument(createSampleDocument("tr"));

    const list = await listDocuments();
    expect(list.map((item) => item.id)).toEqual([second.id, first.id]);
    expect(list[0].blockCount).toBeGreaterThan(0);
    expect(list.every((item) => !item.broken)).toBe(true);
  });

  it("tek belgeyi siler", async () => {
    const document = await saveDocument(createBlankDocument("tr"));
    await deleteDocument(document.id);
    expect(await getDocument(document.id)).toBeNull();
  });

  it("tüm yerel veriyi tek adımda siler", async () => {
    await saveDocument(createSampleDocument("tr"));
    await saveDocument(createBlankDocument("en"));
    expect(await listDocuments()).toHaveLength(2);

    await clearAllLocalData();
    expect(await listDocuments()).toEqual([]);
  });

  it("bilinmeyen kimlik için null döner", async () => {
    expect(await getDocument("yok-boyle-belge")).toBeNull();
  });
});
