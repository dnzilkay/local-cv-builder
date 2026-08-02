import type { ContactField, Locale } from "@/types/resume";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WEB_ADDRESS = /^(?:https?:\/\/)?(?:[\p{L}\d-]+\.)+[\p{L}]{2,}(?:[/?#][^\s]*)?$/iu;
const PHONE_LABEL = /telefon|phone|mobile|gsm|cep/i;

export function contactLinkMode(field: ContactField): NonNullable<ContactField["linkMode"]> {
  return field.linkMode ?? (field.href.trim() ? "custom" : "auto");
}

/** Görünen değerden güvenli bağlantı üretir; kullanıcı isterse kapatabilir veya ezebilir. */
export function resolveContactHref(field: ContactField): string | null {
  const mode = contactLinkMode(field);
  if (mode === "none") return null;
  if (mode === "custom") return normalizeHref(field.href);

  const value = field.value.trim();
  if (!value) return null;
  if (EMAIL.test(value)) return `mailto:${value}`;

  const digits = value.replace(/\D/g, "");
  if (PHONE_LABEL.test(field.label) && digits.length >= 7) {
    return `tel:${value.replace(/[^+\d]/g, "")}`;
  }

  if (/^https?:\/\//i.test(value)) return value;
  if (WEB_ADDRESS.test(value)) return `https://${value}`;
  return null;
}

export function normalizeHref(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^(?:https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (EMAIL.test(trimmed)) return `mailto:${trimmed}`;
  if (/^\+?[\d\s().-]{7,}$/.test(trimmed)) {
    return `tel:${trimmed.replace(/[^+\d]/g, "")}`;
  }
  return `https://${trimmed}`;
}

export function contactLinkDescription(field: ContactField, locale: Locale = "tr") {
  const mode = contactLinkMode(field);
  if (mode === "none") return locale === "tr" ? "Bağlantı kapalı" : "Link disabled";
  const href = resolveContactHref(field);
  if (mode === "custom") {
    return href
      ? locale === "tr" ? "Özel bağlantı" : "Custom link"
      : locale === "tr" ? "Özel bağlantı eksik" : "Custom link missing";
  }
  return href
    ? locale === "tr" ? "Otomatik bağlantı" : "Automatic link"
    : locale === "tr" ? "Düz metin" : "Plain text";
}
