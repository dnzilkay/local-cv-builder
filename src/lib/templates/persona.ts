import { createBlock, uid } from "@/lib/blocks";
import { createBlankDocument } from "@/lib/defaults";
import type { Locale, ResumeDocument } from "@/types/resume";

/**
 * Şablon önizlemelerinde kullanılan ortak persona.
 *
 * Örnek belgeden ayrı tutulur çünkü buradaki metinler kart boyutunda okunaklı olacak
 * kadar kısa seçilmiştir: aynı kişi her şablonda göründüğü için şablonlar arası
 * fark tipografiden ve düzenden gelir, içerik uzunluğundan değil.
 */
/**
 * Portre yerine geçen nötr silüet. Gerçek bir kişi fotoğrafı kullanmamak için
 * çizimdir; fotoğraflı şablonların önizlemesinde portrenin yeri ve boyutu görünsün
 * diye vardır. Yalnızca önizlemede kullanılır, hiçbir belgeye kaydedilmez.
 */
const PLACEHOLDER_PORTRAIT =
  "data:image/svg+xml;base64," +
  btoaSafe(
    // Düz gri silüet "görsel yüklenemedi" gibi okunuyordu. Yumuşak bir geçiş ve
    // düşük kontrastlı ton, aynı bilgiyi verirken bozuk değil kasıtlı görünür.
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ece7dd"/>
          <stop offset="1" stop-color="#d9d2c5"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#bg)"/>
      <circle cx="60" cy="47" r="19" fill="#bcb3a3"/>
      <path d="M20 120c0-23 18-37 40-37s40 14 40 37z" fill="#bcb3a3"/>
    </svg>`,
  );

function btoaSafe(value: string) {
  const compact = value.replace(/\s+/g, " ").trim();
  return typeof btoa === "function" ? btoa(compact) : Buffer.from(compact).toString("base64");
}

export function createPersonaDocument(locale: Locale): ResumeDocument {
  const tr = locale === "tr";
  const document = createBlankDocument(locale);

  document.title = tr ? "Şablon önizlemesi" : "Template preview";
  document.targetRole = tr ? "Ürün Tasarımcısı" : "Product Designer";
  document.header = {
    ...document.header,
    fullName: "Elif Demir",
    headline: tr ? "Kıdemli Ürün Tasarımcısı" : "Senior Product Designer",
    photo: { dataUrl: PLACEHOLDER_PORTRAIT, shape: "circle", size: 26, position: "left" },
    fields: [
      { id: uid(), label: "E-posta", value: "elif@ornek.com", href: "", visible: true },
      { id: uid(), label: "Telefon", value: "+90 532 000 00 00", href: "", visible: true },
      { id: uid(), label: "Konum", value: tr ? "İzmir" : "Izmir", href: "", visible: true },
      { id: uid(), label: "Web", value: "elifdemir.design", href: "", visible: true },
    ],
  };

  const summary = createBlock("text", tr ? "Profesyonel Özet" : "Professional Summary");
  summary.content = {
    kind: "text",
    text: tr
      ? "Karmaşık akışları sadeleştiren, araştırmadan teslime kadar süreci yürüten ürün tasarımcısı. Sekiz yıldır fintek ve e-ticaret ürünlerinde çalışıyorum."
      : "Product designer who simplifies complex flows and owns the process from research to delivery. Eight years across fintech and commerce products.",
  };

  const experience = createBlock("timeline", tr ? "Deneyim" : "Experience");
  experience.content = {
    kind: "timeline",
    items: [
      {
        id: uid(),
        title: tr ? "Kıdemli Ürün Tasarımcısı" : "Senior Product Designer",
        organization: "Kavis",
        location: tr ? "İzmir" : "Izmir",
        startDate: "2023",
        endDate: tr ? "Devam" : "Present",
        url: "",
        description: "",
        highlights: tr
          ? [
              "Ödeme akışını yeniden kurgulayarak tamamlanma oranını %19 artırdım.",
              "Altı ürün ekibinin kullandığı tasarım sistemini kurdum.",
            ]
          : [
              "Rebuilt the checkout flow and raised completion by 19%.",
              "Established the design system used by six product teams.",
            ],
      },
      {
        id: uid(),
        title: tr ? "Ürün Tasarımcısı" : "Product Designer",
        organization: "Mavi Ticaret",
        location: tr ? "Ankara" : "Ankara",
        startDate: "2019",
        endDate: "2023",
        url: "",
        description: "",
        highlights: tr
          ? ["Mobil uygulamayı sıfırdan tasarlayıp 400 bin kullanıcıya ulaştırdım."]
          : ["Designed the mobile app from scratch, reaching 400k users."],
      },
    ],
  };

  const education = createBlock("timeline", tr ? "Eğitim" : "Education");
  education.content = {
    kind: "timeline",
    items: [
      {
        id: uid(),
        title: tr ? "Endüstriyel Tasarım, Lisans" : "B.Des. Industrial Design",
        organization: tr ? "Ege Üniversitesi" : "Ege University",
        location: "",
        startDate: "2015",
        endDate: "2019",
        url: "",
        description: "",
        highlights: [],
      },
    ],
  };

  const skills = createBlock("tags", tr ? "Yetkinlikler" : "Skills");
  skills.content = {
    kind: "tags",
    groups: [
      { id: uid(), label: tr ? "Tasarım" : "Design", tags: ["Figma", "Prototipleme", "Design System"] },
      { id: uid(), label: tr ? "Araştırma" : "Research", tags: ["Kullanıcı testi", "A/B"] },
    ],
  };

  const languages = createBlock("pairs", tr ? "Diller" : "Languages");
  languages.content = {
    kind: "pairs",
    pairs: [
      { id: uid(), name: tr ? "Türkçe" : "Turkish", detail: tr ? "Ana dil" : "Native", meta: "", url: "" },
      { id: uid(), name: tr ? "İngilizce" : "English", detail: "C1", meta: "", url: "" },
    ],
  };

  const projects = createBlock("timeline", tr ? "Projeler" : "Projects");
  projects.content = {
    kind: "timeline",
    items: [
      {
        id: uid(),
        title: tr ? "Erişilebilirlik Rehberi" : "Accessibility Guide",
        organization: tr ? "Açık kaynak" : "Open source",
        location: "",
        startDate: "2024",
        endDate: "",
        url: "",
        description: "",
        highlights: [tr ? "Ekipler için WCAG kontrol listesi hazırladım." : "Built a WCAG checklist for teams."],
      },
    ],
  };

  const certificates = createBlock("pairs", tr ? "Sertifikalar" : "Certifications");
  certificates.content = {
    kind: "pairs",
    pairs: [{ id: uid(), name: tr ? "Erişilebilirlik" : "Accessibility", detail: "IAAP", meta: "2024", url: "" }],
  };

  const achievements = createBlock("achievements", tr ? "Öne Çıkanlar" : "Key Achievements");
  achievements.content = {
    kind: "achievements",
    columns: 2,
    items: [
      {
        id: uid(),
        title: tr ? "Dönüşüm Artışı" : "Conversion Lift",
        icon: "trending-up",
        text: tr
          ? "Ödeme akışını yeniden kurgulayarak tamamlanma oranını %19 artırdım."
          : "Rebuilt the checkout flow and raised completion by 19%.",
      },
      {
        id: uid(),
        title: tr ? "Tasarım Sistemi" : "Design System",
        icon: "lightbulb",
        text: tr
          ? "Altı ürün ekibinin kullandığı bileşen kütüphanesini kurdum."
          : "Built the component library six product teams now use.",
      },
    ],
  };

  document.blocks = [summary, experience, achievements, education, skills, projects, languages, certificates];
  return document;
}
