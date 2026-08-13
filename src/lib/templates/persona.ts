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
  document.targetRole = tr ? "Yazılım Geliştirici" : "Software Developer";
  document.header = {
    ...document.header,
    fullName: "Deniz İlkay",
    headline: tr ? "Yazılım Geliştirici" : "Software Developer",
    photo: { dataUrl: PLACEHOLDER_PORTRAIT, shape: "circle", size: 26, position: "left" },
    fields: [
      { id: uid(), label: "E-posta", value: "dnzilkay1@gmail.com", href: "", visible: true },
      { id: uid(), label: "Konum", value: tr ? "İstanbul" : "Istanbul", href: "", visible: true },
      { id: uid(), label: "GitHub", value: "github.com/dnzilkay", href: "", visible: true },
      { id: uid(), label: "Web", value: "dnzilkay.com", href: "", visible: true },
    ],
  };

  const summary = createBlock("text", tr ? "Profesyonel Özet" : "Professional Summary");
  summary.content = {
    kind: "text",
    text: tr
      ? "Web, mobil ve LLM destekli uygulamalar geliştiren Bilgisayar Mühendisliği öğrencisi. Kullanıcı deneyimi güçlü, hızlı ve sade ürünler geliştiriyorum."
      : "Computer Engineering student building web, mobile, and LLM-powered applications with fast, focused user experiences.",
  };

  const experience = createBlock("timeline", tr ? "Deneyim" : "Experience");
  experience.content = {
    kind: "timeline",
    items: [
      {
        id: uid(),
        title: tr ? "Web & Robotik Geliştirici" : "Web & Robotics Developer",
        organization: "NCT Robotik",
        location: tr ? "İstanbul" : "Istanbul",
        startDate: tr ? "Kas 2025" : "Nov 2025",
        endDate: tr ? "Ara 2025" : "Dec 2025",
        url: "",
        description: "",
        highlights: tr
          ? ["Robotik web arayüzleri geliştirdim ve ROS iletişimini entegre ettim."]
          : ["Built robotic web interfaces and integrated ROS communication."],
      },
      {
        id: uid(),
        title: tr ? "Bilgisayar Mühendisliği Stajyeri" : "Computer Engineering Intern",
        organization: tr ? "Redline Uydu Sistemleri" : "Redline Satellite Systems",
        location: tr ? "İstanbul" : "Istanbul",
        startDate: tr ? "Oca 2023" : "Jan 2023",
        endDate: tr ? "Mar 2023" : "Mar 2023",
        url: "",
        description: "",
        highlights: tr
          ? ["Mobil uygulama ve UI/UX bileşenleri geliştirdim."]
          : ["Developed mobile application and UI/UX components."],
      },
    ],
  };

  const education = createBlock("timeline", tr ? "Eğitim" : "Education");
  education.content = {
    kind: "timeline",
    items: [
      {
        id: uid(),
        title: tr ? "Bilgisayar Mühendisliği, Lisans" : "B.Sc. Computer Engineering",
        organization: tr ? "Pamukkale Üniversitesi" : "Pamukkale University",
        location: "",
        startDate: "2022",
        endDate: "2026",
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
      { id: uid(), label: "Web", tags: ["Next.js", "React", "TypeScript"] },
      { id: uid(), label: tr ? "Mobil & AI" : "Mobile & AI", tags: ["SwiftUI", "Python", "LangChain"] },
    ],
  };

  const languages = createBlock("pairs", tr ? "Diller" : "Languages");
  languages.content = {
    kind: "pairs",
    pairs: [
      { id: uid(), name: tr ? "Türkçe" : "Turkish", detail: tr ? "Ana dil" : "Native", meta: "", url: "" },
      { id: uid(), name: tr ? "İngilizce" : "English", detail: tr ? "Profesyonel" : "Professional", meta: "", url: "" },
    ],
  };

  const projects = createBlock("timeline", tr ? "Projeler" : "Projects");
  projects.content = {
    kind: "timeline",
    items: [
      {
        id: uid(),
        title: "Local CV Builder",
        organization: tr ? "Açık kaynak" : "Open source",
        location: "",
        startDate: "2026",
        endDate: "",
        url: "",
        description: "",
        highlights: [tr ? "Sunucusuz ve ATS odaklı açık kaynak CV oluşturucu." : "Open-source, backend-free resume builder focused on ATS."],
      },
    ],
  };

  document.blocks = [summary, experience, education, skills, projects, languages];
  return document;
}
