import { describe, expect, it } from "vitest";
import { createSampleDocument } from "@/lib/defaults";
import { migrateDocument } from "@/lib/migrate";

const legacyDocument = {
  schemaVersion: 1,
  id: "doc-1",
  title: "Eski CV",
  locale: "tr",
  targetRole: "Yazılım Mühendisi",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
  contact: {
    fullName: "Deniz İlkay",
    headline: "Mühendis",
    email: "deniz@example.com",
    phone: "+90 555",
    location: "İstanbul",
    website: "",
    linkedin: "linkedin.com/in/deniz",
    github: "",
  },
  summary: "Kısa özet.",
  experience: [
    {
      id: "e1",
      title: "Geliştirici",
      organization: "Firma",
      location: "İstanbul",
      startDate: "2024",
      endDate: "Devam",
      url: "",
      highlights: ["Bir başarı", ""],
    },
  ],
  education: [],
  projects: [],
  skills: [{ id: "s1", name: "Diller", items: ["TypeScript"] }],
  certifications: [],
  languages: [{ id: "l1", name: "Türkçe", detail: "Ana dil", date: "", url: "" }],
  awards: [],
  customSections: [{ id: "c1", title: "Gönüllülük", items: [{ id: "c1i", name: "STK", detail: "Mentor", date: "2025", url: "" }] }],
  sectionOrder: ["summary", "experience", "skills", "languages", "custom"],
  visibleSections: { summary: true, experience: true, skills: true, languages: false, custom: true },
  jobDescription: "İlan metni",
  template: { accent: "#264678", fontSize: 10.5 },
};

describe("migrateDocument", () => {
  it("v1 belgesini blok modeline taşır", () => {
    const result = migrateDocument(legacyDocument);
    expect(result).not.toBeNull();
    expect(result?.schemaVersion).toBe(2);
    expect(result?.blocks.map((block) => block.title)).toEqual([
      "Profesyonel Özet",
      "Deneyim",
      "Yetkinlikler",
      "Diller",
      "Gönüllülük",
    ]);
  });

  it("bölüm görünürlüğünü ve içerik tiplerini korur", () => {
    const result = migrateDocument(legacyDocument);
    const languages = result?.blocks.find((block) => block.title === "Diller");
    expect(languages?.visible).toBe(false);
    expect(languages?.content.kind).toBe("pairs");

    const experience = result?.blocks.find((block) => block.title === "Deneyim");
    expect(experience?.content.kind).toBe("timeline");
    // Boş satırlar temizlenir, dolu olanlar korunur.
    expect(experience?.content.kind === "timeline" && experience.content.items[0].highlights).toEqual([
      "Bir başarı",
    ]);
  });

  it("iletişim alanlarını ve temayı aktarır", () => {
    const result = migrateDocument(legacyDocument);
    expect(result?.header.fullName).toBe("Deniz İlkay");
    expect(result?.header.fields.find((field) => field.label === "E-posta")?.value).toBe("deniz@example.com");
    expect(result?.theme.accent).toBe("#264678");
    expect(result?.theme.baseFontSize).toBe(10.5);
  });

  it("güncel belgeyi değiştirmeden geçirir", () => {
    const current = createSampleDocument("tr");
    const result = migrateDocument(current);
    expect(result?.id).toBe(current.id);
    expect(result?.blocks).toHaveLength(current.blocks.length);
  });

  it("eski İlandan yetkinlik grubunu belge okunurken dağıtır", () => {
    const current = createSampleDocument("tr");
    const skills = current.blocks.find((block) => block.content.kind === "tags");
    if (skills?.content.kind !== "tags") throw new Error("Yetkinlik bloğu bulunamadı");
    skills.content.groups.push({
      id: "from-posting",
      label: "İlandan",
      tags: ["FastAPI", "Kod İnceleme", "DevOps"],
    });

    const result = migrateDocument(current);
    const migratedSkills = result?.blocks.find((block) => block.content.kind === "tags");
    expect(migratedSkills?.content.kind).toBe("tags");
    if (migratedSkills?.content.kind !== "tags") return;
    expect(migratedSkills.content.groups.some((group) => group.label === "İlandan")).toBe(false);
    expect(migratedSkills.content.groups.find((group) => group.label === "Araçlar")?.tags).toContain("FastAPI");
    expect(migratedSkills.content.groups.find((group) => group.label === "Yöntemler")?.tags).toEqual([
      "Kod İnceleme",
      "DevOps",
    ]);
  });

  it("sonradan eklenen alanlar eksik olsa da v2 belgeyi kurtarır", () => {
    const current = createSampleDocument("tr");
    // Portre desteği eklenmeden önce kaydedilmiş bir belgeyi taklit eder.
    const older = structuredClone(current) as Record<string, unknown>;
    delete (older.header as Record<string, unknown>).photo;

    const result = migrateDocument(older);
    expect(result).not.toBeNull();
    expect(result?.header.photo).toBeNull();
    expect(result?.wizard).toBeNull();
    expect(result?.blocks).toHaveLength(current.blocks.length);
  });

  it("eksik sihirbaz alt alanlarını varsayılanlarla tamamlar", () => {
    const current = createSampleDocument("tr");
    const older = structuredClone(current) as Record<string, unknown>;
    older.wizard = { version: 1, step: 4 };

    const result = migrateDocument(older);

    expect(result?.wizard).toEqual({
      version: 1,
      step: 4,
      panel: 0,
      completed: false,
      noExperience: false,
      selectedExtras: [],
      photoPreference: "undecided",
    });
  });

  it("geçersiz girdi için null döner", () => {
    expect(migrateDocument(null)).toBeNull();
    expect(migrateDocument({ schemaVersion: 2, id: "" })).toBeNull();
  });
});
