import type { BlockKind, Locale } from "@/types/resume";

/**
 * Blok ekleme menüsünde sunulan hazır başlıklar. Bunlar yalnızca öneridir;
 * kullanıcı her blok başlığını serbestçe değiştirebilir.
 */
export const blockPresets: Record<Locale, Array<{ title: string; kind: BlockKind }>> = {
  tr: [
    { title: "Profesyonel Özet", kind: "text" },
    { title: "Deneyim", kind: "timeline" },
    { title: "Eğitim", kind: "timeline" },
    { title: "Projeler", kind: "timeline" },
    { title: "Yetkinlikler", kind: "tags" },
    { title: "Sertifikalar", kind: "pairs" },
    { title: "Diller", kind: "pairs" },
    { title: "Ödüller", kind: "pairs" },
    { title: "Gönüllü Çalışmalar", kind: "timeline" },
    { title: "Yayınlar", kind: "pairs" },
    { title: "İlgi Alanları", kind: "bullets" },
    { title: "Referanslar", kind: "pairs" },
  ],
  en: [
    { title: "Professional Summary", kind: "text" },
    { title: "Experience", kind: "timeline" },
    { title: "Education", kind: "timeline" },
    { title: "Projects", kind: "timeline" },
    { title: "Skills", kind: "tags" },
    { title: "Certifications", kind: "pairs" },
    { title: "Languages", kind: "pairs" },
    { title: "Awards", kind: "pairs" },
    { title: "Volunteering", kind: "timeline" },
    { title: "Publications", kind: "pairs" },
    { title: "Interests", kind: "bullets" },
    { title: "References", kind: "pairs" },
  ],
};

export const copy = {
  tr: {
    appName: "Local CV Builder",
    localOnly: "Verilerin yalnızca bu cihazda",
    createResume: "CV oluştur",
    openBuilder: "CV’lerim",
    blank: "Boş CV",
    sample: "Örnek CV",
    importProject: "İçe aktar",
  },
  en: {
    appName: "Local CV Builder",
    localOnly: "Your data stays on this device",
    createResume: "Create resume",
    openBuilder: "My resumes",
    blank: "Blank resume",
    sample: "Sample resume",
    importProject: "Import",
  },
} satisfies Record<Locale, Record<string, string>>;
