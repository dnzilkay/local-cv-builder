import { describe, expect, it } from "vitest";
import { analyzeResumeText } from "@/lib/resume-import";
import { resumeDocumentSchema } from "@/lib/resume-schema";

const turkishResume = `
Ada Yılmaz
Kıdemli Yazılım Mühendisi
ada@example.com · +90 555 000 00 00
İstanbul, Türkiye
linkedin.com/in/adayilmaz

PROFESYONEL ÖZET
Ölçeklenebilir web ürünleri geliştiren yazılım mühendisi.

İŞ DENEYİMİ
Kıdemli Yazılım Mühendisi
Northstar Labs
2022 - Devam
• Sayfa açılış süresini %28 azalttım.

EĞİTİM
Örnek Üniversitesi
Bilgisayar Mühendisliği
2016 - 2020

YETKİNLİKLER
Web: TypeScript, React, Next.js
Araçlar: Docker, PostgreSQL
`;

describe("yerel CV metni aktarımı", () => {
  it("kimlik, iletişim ve bilinen bölümleri düzenlenebilir belgeye dönüştürür", () => {
    const analysis = analyzeResumeText(turkishResume, "tr");

    expect(resumeDocumentSchema.safeParse(analysis.document).success).toBe(true);
    expect(analysis.document.header.fullName).toBe("Ada Yılmaz");
    expect(analysis.document.header.headline).toBe("Kıdemli Yazılım Mühendisi");
    expect(analysis.contactCount).toBeGreaterThanOrEqual(4);
    expect(analysis.sectionTitles).toEqual(["Profesyonel Özet", "Deneyim", "Eğitim", "Yetkinlikler"]);

    const experience = analysis.document.blocks.find((block) => block.title === "Deneyim");
    expect(experience?.content.kind).toBe("timeline");
    if (experience?.content.kind === "timeline") {
      expect(experience.content.items[0]).toMatchObject({
        title: "Kıdemli Yazılım Mühendisi",
        organization: "Northstar Labs",
        startDate: "2022",
        endDate: "Devam",
      });
      expect(experience.content.items[0].highlights).toContain("Sayfa açılış süresini %28 azalttım.");
    }
  });

  it("başlık algılayamadığında metni kaybetmeden tek blokta korur", () => {
    const source = "Ada Yılmaz\nÜrün Tasarımcısı\nFigma ile mobil ürünler tasarladım.";
    const analysis = analyzeResumeText(source, "tr");

    expect(analysis.sectionTitles).toEqual(["Aktarılan İçerik"]);
    expect(analysis.warnings).toContain("sections");
    expect(analysis.document.blocks[0].content).toMatchObject({ kind: "text" });
  });

  it("boş metni reddeder", () => {
    expect(() => analyzeResumeText("   \n", "en")).toThrow("no text");
  });
});
