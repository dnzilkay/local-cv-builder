import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { calculateAts } from "@/lib/ats";
import { getDocument, saveDocument } from "@/lib/db";
import { createBlankDocument } from "@/lib/defaults";
import { startWizard } from "@/lib/wizard";
import {
  addSuggestedSkill,
  getTimelineItems,
  getSkillGroup,
  organizeSuggestedSkillGroups,
  setContactValue,
  setNoExperience,
  setSkillGroup,
  setSummary,
  toggleWizardExtra,
  updateTimelineItem,
} from "@/lib/wizard-document";

function identity(document: ReturnType<typeof createBlankDocument>) {
  let next = { ...document, header: { ...document.header, fullName: "Deniz İlkay", headline: "Yazılım Mühendisi" } };
  next = setContactValue(next, "email", "deniz@example.com");
  next = setContactValue(next, "phone", "+90 555 000 00 00");
  next = setContactValue(next, "location", "İstanbul");
  return next;
}

const longSummary = "Kullanıcı ihtiyaçlarını ölçülebilir ürün sonuçlarına dönüştüren, TypeScript ve React ile erişilebilir uygulamalar geliştiren yazılım mühendisiyim. Ürün ekipleriyle uçtan uca teslim süreçlerini yönetiyorum.";
const longHighlights = [
  "Ödeme akışını React ve TypeScript ile yeniden kurarak tamamlanma oranını %28 artırdım.",
  "Otomatik test altyapısını geliştirerek sürüm öncesi hata sayısını belirgin biçimde azalttım.",
  "Ürün ve tasarım ekipleriyle çalışarak üç kritik kullanıcı yolculuğunu daha anlaşılır hâle getirdim.",
];

describe("sihirbaz belge eşlemesi", () => {
  it("ilan önerisini kaynak grubu oluşturmadan araç veya yönteme ekler", () => {
    let document = startWizard(createBlankDocument("tr"));
    document = addSuggestedSkill(document, "Docker");
    document = addSuggestedSkill(document, "Kod İnceleme");

    expect(getSkillGroup(document, "Araçlar")).toContain("Docker");
    expect(getSkillGroup(document, "Yöntemler")).toContain("Kod İnceleme");
    expect(getSkillGroup(document, "İlandan")).toEqual([]);
  });

  it("eski İlandan grubunu iki anlamlı gruba dağıtır", () => {
    let document = startWizard(createBlankDocument("tr"));
    document = setSkillGroup(document, "İlandan", ["PostgreSQL", "Docker", "Hata Ayıklama", "SOLID", "Mikroservisler"]);
    document = organizeSuggestedSkillGroups(document);

    expect(getSkillGroup(document, "Araçlar")).toEqual(["PostgreSQL", "Docker"]);
    expect(getSkillGroup(document, "Yöntemler")).toEqual(["Hata Ayıklama", "SOLID", "Mikroservisler"]);
    expect(getSkillGroup(document, "İlandan")).toEqual([]);
  });

  it("temsili dolu akışta en az 85 içerik puanı üretir", () => {
    let document = identity(startWizard(createBlankDocument("tr")));
    document = setSummary(document, longSummary);
    document = updateTimelineItem(document, "experience", 0, {
      title: "Yazılım Mühendisi",
      organization: "Northstar Labs",
      startDate: "2023",
      endDate: "Devam",
      highlights: longHighlights,
    });
    document = updateTimelineItem(document, "education", 0, {
      title: "Bilgisayar Mühendisliği",
      organization: "Örnek Üniversitesi",
      startDate: "2019",
      endDate: "2023",
    });
    document = setSkillGroup(document, "Araçlar", ["TypeScript", "React", "Node.js", "SQL"]);

    expect(calculateAts(document).content).toBeGreaterThanOrEqual(85);
  });

  it("deneyimsiz ve proje ağırlıklı akışta en az 85 içerik puanı üretir", () => {
    let document = identity(startWizard(createBlankDocument("tr")));
    document = setNoExperience(document, true);
    document = toggleWizardExtra(document, "projects");
    document = setSummary(document, longSummary);
    document = updateTimelineItem(document, "projects", 0, {
      title: "Yerel CV Oluşturucu",
      organization: "Kişisel proje",
      startDate: "2025",
      highlights: longHighlights,
    });
    document = updateTimelineItem(document, "education", 0, {
      title: "Bilgisayar Mühendisliği",
      organization: "Örnek Üniversitesi",
      startDate: "2021",
      endDate: "2025",
    });
    document = setSkillGroup(document, "Araçlar", ["TypeScript", "React", "IndexedDB", "Vitest"]);

    expect(getTimelineItems(document, "projects")).toHaveLength(1);
    expect(calculateAts(document).content).toBeGreaterThanOrEqual(85);
  });

  it("sihirbaz çıktısını editörün okuduğu depoya alan kaybı olmadan devreder", async () => {
    let document = identity(startWizard(createBlankDocument("tr")));
    document = setSummary(document, longSummary);
    document = updateTimelineItem(document, "experience", 0, {
      title: "Yazılım Mühendisi",
      organization: "Northstar Labs",
      startDate: "2023",
      highlights: longHighlights,
    });

    const saved = await saveDocument(document);
    const restored = await getDocument(document.id);

    expect(restored).toEqual(saved);
  });
});
