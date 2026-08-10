import type { ContactField, Locale } from "@/types/resume";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WEB_ADDRESS = /^(?:https?:\/\/)?(?:[\p{L}\d-]+\.)+[\p{L}]{2,}(?:[/?#][^\s]*)?$/iu;
const PHONE_LABEL = /telefon|phone|mobile|gsm|cep/i;
const LOCATION_LABEL = /konum|location|adres|address|şehir|city/i;
const EMAIL_LABEL = /e-?posta|e-?mail/i;
const WEB_LABEL = /web|website|internet sitesi|portfolyo|portfolio/i;

export type ContactIconKind = "email" | "phone" | "location" | "linkedin" | "github" | "web";

/** Alan adı, değeri ve bağlantısından iletişim satırında kullanılacak simgeyi seçer. */
export function contactIconKind(field: ContactField): ContactIconKind {
  const label = field.label.toLocaleLowerCase("tr");
  const haystack = `${field.label} ${field.value} ${field.href}`.toLocaleLowerCase("tr");
  // Açıkça seçilen alan türü, geçici olarak uyumsuz bir değer yazılsa bile
  // dropdown ve CV ikonunun sabit kalması için otomatik değer tespitinden önceliklidir.
  if (label.includes("linkedin")) return "linkedin";
  if (label.includes("github")) return "github";
  if (EMAIL_LABEL.test(label)) return "email";
  if (PHONE_LABEL.test(label)) return "phone";
  if (LOCATION_LABEL.test(label)) return "location";
  if (WEB_LABEL.test(label)) return "web";

  if (haystack.includes("linkedin")) return "linkedin";
  if (haystack.includes("github")) return "github";
  if (EMAIL.test(field.value.trim())) return "email";
  if (/^tel:/i.test(field.href)) return "phone";
  return "web";
}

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
  const kind = contactIconKind(field);
  if (kind === "email") return EMAIL.test(value) ? `mailto:${value}` : null;

  const digits = value.replace(/\D/g, "");
  if (kind === "phone") return digits.length >= 7 ? `tel:${value.replace(/[^+\d]/g, "")}` : null;
  if (kind === "location") return null;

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
