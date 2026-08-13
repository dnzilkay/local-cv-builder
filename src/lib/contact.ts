import type { BrandIconKind } from "@/lib/contact-icons";
import type { ContactField, Locale } from "@/types/resume";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WEB_ADDRESS = /^(?:https?:\/\/)?(?:[\p{L}\d-]+\.)+[\p{L}]{2,}(?:[/?#][^\s]*)?$/iu;
const PHONE_LABEL = /telefon|phone|mobile|gsm|cep/i;
const LOCATION_LABEL = /konum|location|adres|address|şehir|city/i;
const EMAIL_LABEL = /e-?posta|e-?mail/i;
const WEB_LABEL = /web|website|internet sitesi|portfolyo|portfolio/i;

/** Kendi çizgi simgesi olan, platforma bağlı olmayan iletişim türleri. */
export type GenericIconKind = "email" | "phone" | "location" | "web";

export type ContactIconKind = GenericIconKind | BrandIconKind;

/**
 * Platform tanıma tablosu.
 *
 * `label`, kullanıcının alana verdiği ada bakar ve değerden bağımsız olarak
 * kazanır: alan "YouTube" diye adlandırılmışsa içine geçici olarak yanlış bir
 * adres yazılsa da simge zıplamaz. `address` ise değer veya bağlantıdaki alan
 * adını arar; adresler kısaltılabildiği için (`t.me`, `wa.me`, `youtu.be`)
 * her platformun bilinen tüm konakları burada sayılır.
 *
 * Alan adları nokta ile aranır: çıplak bir "x" ya da "medium" kelimesi sıradan
 * bir metinde çok geçer ve konak araması olmadan yanlış simge seçilirdi.
 */
const PLATFORMS: { kind: ContactIconKind; label: RegExp; address: RegExp }[] = [
  { kind: "linkedin", label: /linkedin/, address: /linkedin\.com/ },
  { kind: "github", label: /github/, address: /github\.com|github\.io/ },
  { kind: "gitlab", label: /gitlab/, address: /gitlab\.com/ },
  { kind: "youtube", label: /youtube/, address: /youtube\.com|youtu\.be/ },
  { kind: "x", label: /^x$|twitter/, address: /twitter\.com|(?:^|\/\/|\.)x\.com/ },
  { kind: "instagram", label: /instagram/, address: /instagram\.com/ },
  { kind: "facebook", label: /facebook/, address: /facebook\.com|fb\.com|fb\.me/ },
  { kind: "stackoverflow", label: /stack ?overflow/, address: /stackoverflow\.com|stackexchange\.com/ },
  { kind: "medium", label: /medium/, address: /medium\.com/ },
  { kind: "behance", label: /behance/, address: /behance\.net/ },
  { kind: "dribbble", label: /dribbble/, address: /dribbble\.com/ },
  { kind: "telegram", label: /telegram/, address: /telegram\.(?:me|org)|t\.me/ },
  { kind: "whatsapp", label: /whatsapp/, address: /whatsapp\.com|wa\.me/ },
  { kind: "discord", label: /discord/, address: /discord\.(?:com|gg)/ },
  { kind: "twitch", label: /twitch/, address: /twitch\.tv/ },
  { kind: "kaggle", label: /kaggle/, address: /kaggle\.com/ },
  { kind: "orcid", label: /orcid/, address: /orcid\.org/ },
  { kind: "bluesky", label: /bluesky|bsky/, address: /bsky\.app/ },
  { kind: "threads", label: /threads/, address: /threads\.(?:net|com)/ },
  { kind: "substack", label: /substack/, address: /substack\.com/ },
  { kind: "xing", label: /xing/, address: /xing\.com/ },
  { kind: "indeed", label: /indeed/, address: /indeed\.com/ },
];

/** Alan adı, değeri ve bağlantısından iletişim satırında kullanılacak simgeyi seçer. */
export function contactIconKind(field: ContactField): ContactIconKind {
  const label = field.label.toLocaleLowerCase("tr");
  const haystack = `${field.label} ${field.value} ${field.href}`.toLocaleLowerCase("tr");
  // Açıkça seçilen alan türü, geçici olarak uyumsuz bir değer yazılsa bile
  // dropdown ve CV ikonunun sabit kalması için otomatik değer tespitinden önceliklidir.
  const labelled = PLATFORMS.find((platform) => platform.label.test(label));
  if (labelled) return labelled.kind;
  if (EMAIL_LABEL.test(label)) return "email";
  if (PHONE_LABEL.test(label)) return "phone";
  if (LOCATION_LABEL.test(label)) return "location";
  if (WEB_LABEL.test(label)) return "web";

  const addressed = PLATFORMS.find((platform) => platform.address.test(haystack));
  if (addressed) return addressed.kind;
  if (EMAIL.test(field.value.trim())) return "email";
  if (/^tel:/i.test(field.href)) return "phone";
  return "web";
}

export function contactLinkMode(field: ContactField): NonNullable<ContactField["linkMode"]> {
  return field.linkMode ?? (field.href.trim() ? "custom" : "auto");
}

/**
 * Satırda görünecek metin. Simge zaten hangi platform olduğunu söylediğinde
 * `linkedin.com/in/denizilkay` yazmanın bilgi değeri yoktur; dar yan sütunda
 * ise adres ikonundan kopup alt satıra düşer. Simge varsa profil adresi
 * kullanıcı adına indirgenir — bağlantının kendisi değişmez, tıklanabilirlik
 * korunur. Simge kapalıyken kısaltma yapılmaz, aksi hâlde çıplak bir kullanıcı
 * adı hangi platforma ait olduğunu söylemezdi.
 */
export function contactDisplayValue(field: ContactField, withIcon: boolean): string {
  const value = field.value.trim();
  if (!withIcon) return value;

  const kind = contactIconKind(field);
  // Genel türlerin gösterdiği şey zaten kısadır (e-posta, telefon, şehir) ya da
  // adresin kendisi bilgidir (kişisel site); yalnızca profil bağlantıları kırpılır.
  if (kind === "email" || kind === "phone" || kind === "location" || kind === "web") return value;

  const handle = value
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "")
    .replace(PROFILE_PREFIX, "");

  // İçinde hâlâ eğik çizgi varsa beklenmedik bir adres yapısıdır; kırpmak
  // yerine kullanıcının yazdığı değer olduğu gibi bırakılır.
  return handle && !handle.includes("/") ? handle : value;
}

/**
 * Profil adresinin kullanıcı adından önce gelen kısmı. Platformlar kullanıcıyı
 * farklı yollara koyar (`/in/`, `/company/`, `/c/`, `/u/`), bu yüzden konak adı
 * ile birlikte bu ara segmentler de atılır.
 */
const PROFILE_PREFIX =
  /^(?:[\w-]+\.)*(?:linkedin\.com|github\.com|gitlab\.com|youtube\.com|youtu\.be|twitter\.com|x\.com|instagram\.com|facebook\.com|fb\.me|stackoverflow\.com|medium\.com|behance\.net|dribbble\.com|telegram\.me|t\.me|wa\.me|whatsapp\.com|discord\.gg|discord\.com|twitch\.tv|kaggle\.com|orcid\.org|bsky\.app|threads\.net|threads\.com|substack\.com|xing\.com|indeed\.com)\/(?:in|company|pub|profile|users|user|c|u|channel|invite)?\/?/i;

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
