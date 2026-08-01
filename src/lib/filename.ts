import type { ResumeDocument } from "@/types/resume";

export function slugifyFilename(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function createPdfFilename(document: ResumeDocument) {
  const parts = [
    document.header.fullName || document.title,
    document.targetRole,
    document.locale.toUpperCase(),
    "CV",
  ].filter(Boolean);
  return `${slugifyFilename(parts.join("_")) || "Resume"}.pdf`;
}
