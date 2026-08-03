import { describe, expect, it } from "vitest";
import { createBlankDocument, createSampleDocument } from "@/lib/defaults";
import { addKeywordToSkills, extractPostingSkills, extractSkillSuggestions } from "@/lib/skills";

/** Gerçek bir ilanın kritik yeri: ilk satırlar başlık, adres ve çalışma düzenidir. */
const posting = `İş ilanı hakkında
Android Developer

📍 Location: Akmerkez (4 Days in Office, 1 Day Remote)
⏳ Job Type: Full Time

About Slayz

Slayz is a modern investment platform operating in Turkey's capital markets.

Who You Are

• Strong knowledge of Kotlin and modern Android development.
• Experience with Jetpack Compose, Android SDK, and reusable UI components.
• Good understanding of MVVM, Clean Architecture, or other patterns.
• Experience integrating REST APIs, JSON, and backend services.`;

describe("ilandan yetkinlik çıkarımı", () => {
  it("ilanın başlık ve adres satırından kelime önermez", () => {
    const suggestions = extractSkillSuggestions(posting);
    for (const noise of ["ilanı", "hakkında", "Location", "Akmerkez", "Days", "in", "Office", "Remote", "Job"]) {
      expect(suggestions).not.toContain(noise);
    }
  });

  it("ilanın asıl aradığı yetkinlikleri yakalar", () => {
    const suggestions = extractSkillSuggestions(posting);
    for (const skill of ["Kotlin", "Jetpack Compose", "Android SDK", "MVVM", "Clean Architecture", "REST API"]) {
      expect(suggestions).toContain(skill);
    }
  });

  it("çok kelimeli terimi tek parça sayar, parçasını ayrıca saymaz", () => {
    const skills = extractPostingSkills("Jetpack Compose ile Clean Architecture uyguladık.");
    expect(skills).toEqual(["Jetpack Compose", "Clean Architecture"]);
  });

  it("eş adları kanonik yazıma çevirir", () => {
    expect(extractPostingSkills("RESTful APIs ve nodejs tecrübesi.")).toEqual(["REST API", "Node.js"]);
  });

  it("Türkçe ekleri soyarak eşleştirir", () => {
    expect(extractPostingSkills("Mikroservislerde ve Kubernetes'te deneyim.")).toEqual([
      "Microservices",
      "Kubernetes",
    ]);
  });

  it("gereksinim bölümündeki terimi tanıtım bölümündekinin önüne koyar", () => {
    const skills = extractPostingSkills(`Hakkımızda
Ekibimiz Python ile çalışır.

Aranan nitelikler
Kotlin bilgisi.`);
    expect(skills).toEqual(["Kotlin", "Python"]);
  });

  it("aynı satırda tekrarlanan eş adlar terimi öne taşımaz", () => {
    const inflated = "Release management, publishing ve application signing bilgisi.\nKotlin.\nKotlin.";
    expect(extractPostingSkills(inflated)[0]).toBe("Kotlin");
  });

  it("sözlükte olmayan kısaltmayı yalnızca tekrar ediyorsa önerir", () => {
    expect(extractPostingSkills("TEFAS fonları ve US Stocks.")).not.toContain("US");
    expect(extractPostingSkills("KYC süreçleri.\nKYC doğrulaması.")).toContain("KYC");
  });

  it("CV'de zaten yazan yetkinliği önermez ve sınırı aşmaz", () => {
    const suggestions = extractSkillSuggestions(posting, ["kotlin"], 3);
    expect(suggestions).not.toContain("Kotlin");
    expect(suggestions).toHaveLength(3);
  });

  it("boş ilan metninde öneri üretmez", () => {
    expect(extractSkillSuggestions("   ")).toEqual([]);
  });
});

describe("yetkinliği belgeye ekleme", () => {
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
