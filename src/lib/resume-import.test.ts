import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { analyzeResumeText } from "@/lib/resume-import";
import { resumeDocumentSchema } from "@/lib/resume-schema";
import type { Locale } from "@/types/resume";

type ImportFixture = {
  id: string;
  description: string;
  researchSource: { name: string; url: string };
  locale: Locale;
  input: string;
  expected: {
    fullName: string;
    headline: string;
    contactValues: string[];
    sectionTitles: string[];
    timeline: {
      section: string;
      title: string;
      organization: string;
      startDate: string;
      endDate: string;
      highlight: string;
      count?: number;
    };
    tags?: string[];
  };
};

const fixtureDirectory = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../test/fixtures/resume-import",
);
const fixtures = readdirSync(fixtureDirectory)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .map((file) => JSON.parse(readFileSync(join(fixtureDirectory, file), "utf8")) as ImportFixture);

describe("yerel CV metni aktarımı", () => {
  it.each(fixtures)("$id: $description", (fixture) => {
    const analysis = analyzeResumeText(fixture.input, fixture.locale);

    expect(resumeDocumentSchema.safeParse(analysis.document).success).toBe(true);
    expect(analysis.document.header.fullName).toBe(fixture.expected.fullName);
    expect(analysis.document.header.headline).toBe(fixture.expected.headline);
    expect(analysis.document.header.fields.map((field) => field.value)).toEqual(
      expect.arrayContaining(fixture.expected.contactValues),
    );
    expect(analysis.sectionTitles).toEqual(fixture.expected.sectionTitles);

    const timeline = analysis.document.blocks.find((block) => block.title === fixture.expected.timeline.section);
    expect(timeline?.content.kind).toBe("timeline");
    if (timeline?.content.kind === "timeline") {
      if (fixture.expected.timeline.count) expect(timeline.content.items).toHaveLength(fixture.expected.timeline.count);
      expect(timeline.content.items[0]).toMatchObject({
        title: fixture.expected.timeline.title,
        organization: fixture.expected.timeline.organization,
        startDate: fixture.expected.timeline.startDate,
        endDate: fixture.expected.timeline.endDate,
      });
      if (fixture.expected.timeline.highlight) {
        expect(timeline.content.items[0].highlights).toContain(fixture.expected.timeline.highlight);
      }
    }

    if (fixture.expected.tags) {
      const tags = analysis.document.blocks
        .filter((block) => block.content.kind === "tags")
        .flatMap((block) => block.content.kind === "tags" ? block.content.groups.flatMap((group) => group.tags) : []);
      expect(tags).toEqual(expect.arrayContaining(fixture.expected.tags));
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

  it("etiketli akademik CV'de açıklama içindeki yılları yeni deneyim saymaz", () => {
    const source = `İLKNUR AKA

İŞ DENEYİMİ
Tarihler\tEylül 1990 – Eylül 2012
İşverenin Adı\tBİLKENT ÜNİVERSİTESİ
Almanca Birimi
Çalışılan Pozisyon\tÖğretim Görevlisi
Alınan Görevler ve\t▪ Derslerin yürütülmesi
Sorumluluklar\t▪ 1991-1993 yılları arası birim başkanlığının yürütülmesi

Tarihler\tKasım 1982 – Ağustos 1990
İşverenin Adı\tHACETTEPE ÜNİVERSİTESİ
Çalışılan Pozisyon\tOkutman
Alınan Görevler ve Sorumluluklar\t▪ Program geliştirme`;
    const analysis = analyzeResumeText(source, "tr");
    const experience = analysis.document.blocks.find((block) => block.title === "Deneyim");
    expect(experience?.content.kind).toBe("timeline");
    if (experience?.content.kind !== "timeline") return;
    expect(experience.content.items).toHaveLength(2);
    expect(experience.content.items[0]).toMatchObject({
      title: "Öğretim Görevlisi",
      organization: "BİLKENT ÜNİVERSİTESİ Almanca Birimi",
      startDate: "Eylül 1990",
      endDate: "Eylül 2012",
    });
    expect(experience.content.items[0].highlights[0]).toBe("Derslerin yürütülmesi");
  });

  it("tablo hücresinde tarihle birleşen ünvanı kurumdan ayırır", () => {
    const source = `Mehmet Tevfik Gürsu

İŞ DENEYİMİ
Tarihler\tÜnvan\tŞirket\tŞehir
•\t2015-\tUzman\tBAŞKENT / Mimarlık Bölümü\tAnkara
•\t2013-2015 DSÜ Öğretim Görevlisi\tBAŞKENT / Mimarlık Bölümü\tAnkara
•\t1987-1991 Proje (Tasarım) Müdür Yardımcısı MESA Mesken Sanayii A.Ş.\tAnkara`;
    const analysis = analyzeResumeText(source, "tr");
    const experience = analysis.document.blocks.find((block) => block.title === "Deneyim");
    expect(experience?.content.kind).toBe("timeline");
    if (experience?.content.kind !== "timeline") return;
    expect(experience.content.items).toHaveLength(3);
    expect(experience.content.items[1]).toMatchObject({ title: "DSÜ Öğretim Görevlisi", organization: "BAŞKENT / Mimarlık Bölümü" });
    expect(experience.content.items[2]).toMatchObject({ title: "Proje (Tasarım) Müdür Yardımcısı", organization: "MESA Mesken Sanayii A.Ş." });
  });

  it("yatay dil matrisini dil başına tek kayda dönüştürür", () => {
    const analysis = analyzeResumeText(`İlknur Aka\n\nYABANCI DİLLER\nALMANCA\tİNGİLİZCE\n• Okuma\tC2\tA1\n• Yazma\tC2\tA1\n• Konuşma\tC2\tA1`, "tr");
    const languages = analysis.document.blocks.find((block) => block.title === "Diller");
    expect(languages?.content.kind).toBe("pairs");
    if (languages?.content.kind !== "pairs") return;
    expect(languages.content.pairs.map(({ name, detail }) => ({ name, detail }))).toEqual([
      { name: "ALMANCA", detail: "C2" },
      { name: "İNGİLİZCE", detail: "A1" },
    ]);
  });

  it("virgüllü proje adını konum saymaz ve başlığı maddelerde tekrarlamaz", () => {
    const analysis = analyzeResumeText(`Mae Mustang\n\nPROJECTS\nDraft Queens Fantasy Football (Team of 4) | Java, JavaScript\tSpring 20xx\n• Built a simulation.`, "en");
    const projects = analysis.document.blocks.find((block) => block.title === "Projects");
    expect(projects?.content.kind).toBe("timeline");
    if (projects?.content.kind !== "timeline") return;
    expect(projects.content.items[0]).toMatchObject({
      title: "Draft Queens Fantasy Football (Team of 4)",
      organization: "Java, JavaScript",
      highlights: ["Built a simulation."],
    });
  });

  it("sayfa sonundaki iletişim bilgilerini ve ayrı ünvan alanını bulur", () => {
    const source = `Mehmet Tevfik Gürsu

EĞİTİM DURUMU
•\tLise\t: Ankara Atatürk Lisesi
•\tÜniversite\t: ODTÜ Mimarlık Fakültesi Mimarlık Bölümü - Ocak / 1976 – Lisans

Ünvan
•\tMimar

İLETİŞİM BİLGİLERİ
•\tAdres\t: Bağlıca-ANKARA
•\tTelefon\t: (312) 246 6666 / 1049 - 0533 434 0112
•\tE-posta\t: mtgursu@example.com`;
    const analysis = analyzeResumeText(source, "tr");
    expect(analysis.document.header.headline).toBe("Mimar");
    expect(analysis.document.header.fields.map((field) => field.value)).toEqual([
      "mtgursu@example.com",
      "(312) 246 6666 / 1049 - 0533 434 0112",
      "Bağlıca-ANKARA",
    ]);
    const education = analysis.document.blocks.find((block) => block.title === "Eğitim");
    expect(education?.content.kind).toBe("timeline");
    if (education?.content.kind !== "timeline") return;
    expect(education.content.items.map(({ title, organization, startDate }) => ({ title, organization, startDate }))).toEqual([
      { title: "Lise", organization: "Ankara Atatürk Lisesi", startDate: "" },
      { title: "Lisans", organization: "ODTÜ Mimarlık Fakültesi Mimarlık Bölümü", startDate: "1976" },
    ]);
  });

  it("yalnızca eksik zaman çizelgesi alanlarını kullanıcı kontrolüne işaretler", () => {
    const analysis = analyzeResumeText(`Ada Yılmaz\n\nEĞİTİM\nLisans`, "tr");
    const education = analysis.document.blocks.find((block) => block.title === "Eğitim");
    expect(education).toBeDefined();
    expect(analysis.review.issueCount).toBe(2);
    expect(analysis.review.byBlock[education!.id]).toEqual([
      { itemIndex: 0, field: "organization" },
      { itemIndex: 0, field: "date" },
    ]);
  });
});
