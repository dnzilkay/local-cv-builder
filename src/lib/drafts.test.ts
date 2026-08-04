import { describe, expect, it } from "vitest";
import { createBlankDocument, createSampleDocument } from "@/lib/defaults";
import { emptyDraftIds, findReusableDraft, isEmptyDraft } from "@/lib/drafts";
import { startWizard } from "@/lib/wizard";
import { setContactValue, setSummary } from "@/lib/wizard-document";

const emptyDraft = () => startWizard(createBlankDocument("tr"));

describe("kullanılmamış sihirbaz taslakları", () => {
  it("hiç doldurulmamış taslağı boş sayar", () => {
    expect(isEmptyDraft(emptyDraft())).toBe(true);
  });

  it("sihirbazdan geçmemiş belgeye hiç dokunmaz", () => {
    // Şablonla kurulan boş belge de dahil: kullanıcı onu bilerek oluşturdu.
    expect(isEmptyDraft(createBlankDocument("tr"))).toBe(false);
    expect(isEmptyDraft(createSampleDocument("tr"))).toBe(false);
  });

  it("tamamlanmış sihirbaz belgesini boş saymaz", () => {
    const completed = emptyDraft();
    expect(isEmptyDraft({ ...completed, wizard: { ...completed.wizard!, completed: true } })).toBe(false);
  });

  it("tek bir alan doldurulduğunda taslağı korur", () => {
    const base = emptyDraft();
    expect(isEmptyDraft({ ...base, targetRole: "Eczacı" })).toBe(false);
    expect(isEmptyDraft({ ...base, jobDescription: "Kotlin" })).toBe(false);
    expect(isEmptyDraft({ ...base, header: { ...base.header, fullName: "Almila" } })).toBe(false);
    expect(isEmptyDraft({ ...base, header: { ...base.header, headline: "Eczacı" } })).toBe(false);
    expect(isEmptyDraft(setContactValue(base, "email", "a@b.co"))).toBe(false);
    expect(isEmptyDraft(setSummary(base, "Tek cümle."))).toBe(false);
  });

  it("yalnızca fotoğraf yüklenmiş taslağı korur", () => {
    const base = emptyDraft();
    const photo = { dataUrl: "data:image/jpeg;base64,AAAA", shape: "circle", size: 28, position: "left" } as const;
    expect(isEmptyDraft({ ...base, header: { ...base.header, photo } })).toBe(false);
  });

  it("bölüm başlıkları tek başına içerik sayılmaz", () => {
    // Yeni belgede "Profesyonel Özet", "Deneyim" gibi başlıklar hazır gelir.
    const draft = emptyDraft();
    expect(draft.blocks.length).toBeGreaterThan(0);
    expect(isEmptyDraft(draft)).toBe(true);
  });

  it("yeniden kullanılacak taslağı ve temizlenecekleri ayırır", () => {
    const first = emptyDraft();
    const second = emptyDraft();
    const kept = { ...emptyDraft(), targetRole: "Eczacı" };
    const documents = [first, kept, second];

    expect(findReusableDraft(documents)?.id).toBe(first.id);
    expect(emptyDraftIds(documents)).toEqual([first.id, second.id]);
    expect(findReusableDraft([kept])).toBeNull();
  });
});
