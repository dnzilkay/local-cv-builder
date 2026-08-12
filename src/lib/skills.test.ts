import { describe, expect, it } from "vitest";
import { createBlankDocument, createSampleDocument } from "@/lib/defaults";
import {
  addKeywordToSkills,
  extractPostingSkills,
  extractSkillSuggestions,
  isKnownSkill,
  resolveSkillName,
  searchSkillSuggestions,
  skillGroupForSuggestion,
} from "@/lib/skills";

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

  it("hedef pozisyondaki teknolojiyi ilanda bir kez geçse de başa alır", () => {
    // Gerçek bir ilandan: "Java" tek satırda, "ekip yönetimi" iki satırda geçiyor.
    const jobPosting = `Gerekli Nitelikler
* Java, JSF, JPA, web teknolojilerine hakim
* Ekip yönetimi ve çalışmasına yatkın

İŞ TANIMI
* Ekip yönetimi ve görevlerine destek sağlamak`;

    expect(extractPostingSkills(jobPosting)[0]).not.toBe("Java");
    expect(extractPostingSkills(jobPosting, "Java Yazılım Mühendisi")[0]).toBe("Java");
  });

  it("çok kelimeli ifadenin son kelimesindeki Türkçe eki soyar", () => {
    expect(extractPostingSkills("Kodlama standartları, kod incelemeleri ve birim testleri.")).toEqual([
      "Code Review",
      "Unit Testing",
    ]);
  });

  it("yan hak ve işe alım süreci bölümlerini gereksinimlerin gerisinde tutar", () => {
    const jobPosting = `Aranan nitelikler
Python deneyimi.

What We Offer
MacBook Pro ve Docker eğitimi.

Our Hiring Process
Docker ile ilgili bir görev vereceğiz.
Docker sorularımız olacak.`;

    // Docker üç satırda, Python bir satırda geçiyor; yine de Python önde olmalı.
    expect(extractPostingSkills(jobPosting)[0]).toBe("Python");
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

describe("yetkinlik giriş önerileri", () => {
  it("etiket ve eş adlarda arayıp kanonik adı önerir", () => {
    expect(searchSkillSuggestions("type")).toContain("TypeScript");
    expect(searchSkillSuggestions("powerbi")[0]).toBe("Power BI");
  });

  it("Türkçe CV'de kavramsal terimleri Türkçe, özel adları özgün gösterir", () => {
    expect(searchSkillSuggestions("makine", [], 6, "tr")[0]).toBe("Makine Öğrenmesi");
    expect(searchSkillSuggestions("user research", [], 6, "tr")[0]).toBe("Kullanıcı Araştırması");
    expect(searchSkillSuggestions("react", [], 6, "tr")[0]).toBe("React");
  });

  it("daha önce eklenen yetkinliği yeniden önermez", () => {
    expect(searchSkillSuggestions("react", ["React"])).not.toContain("React");
  });

  it("eş adı kanonikleştirir, sözlük dışı terimi korur", () => {
    expect(resolveSkillName("ts")).toBe("TypeScript");
    expect(resolveSkillName("machine learning", "tr")).toBe("Makine Öğrenmesi");
    expect(resolveSkillName("kullanıcı araştırması", "en")).toBe("User Research");
    expect(resolveSkillName("  Özel   Analiz  ")).toBe("Özel Analiz");
    expect(isKnownSkill("reactjs")).toBe(true);
    expect(isKnownSkill("Özel Analiz")).toBe(false);
  });

  it("ilan önerilerini araç ve yöntem olarak sınıflandırır", () => {
    for (const tool of ["PostgreSQL", "Docker", "Kubernetes", "FastAPI", "Python", "React"]) {
      expect(skillGroupForSuggestion(tool)).toBe("tools");
    }
    for (const method of ["Hata Ayıklama", "Kod İnceleme", "SOLID", "REST API", "Mikroservisler", "CI/CD", "DevOps"]) {
      expect(skillGroupForSuggestion(method)).toBe("methods");
    }
  });
});
