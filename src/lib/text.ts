import type { Locale } from "@/types/resume";

const stopWords: Record<Locale, Set<string>> = {
  tr: new Set(["ve", "veya", "ile", "bir", "bu", "için", "olan", "olarak", "en", "da", "de", "mi"]),
  en: new Set(["and", "or", "with", "a", "an", "the", "for", "to", "of", "in", "on", "is", "are"]),
};

/**
 * Karşılaştırma için ortak yazım: küçük harf, aksansız, yalnızca harf/rakam ve
 * teknoloji adlarında anlam taşıyan `+ # .` işaretleri kalır (c++, c#, node.js).
 */
export function normalizeText(value: string) {
  return value
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9+#.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(value: string, locale: Locale) {
  return [
    ...new Set(
      normalizeText(value)
        .split(" ")
        .map((token) => token.replace(/^\.+|\.+$/g, ""))
        .filter((token) => token.length > 1 && !stopWords[locale].has(token)),
    ),
  ];
}

/**
 * `normalizeText` çıktısını kelimelere böler. `tokenize`'dan farkı: tekrarları
 * korur ve baştaki noktayı silmez — sıralamada sıklık, sözlükte `.net` gerekir.
 */
export function words(value: string) {
  return normalizeText(value)
    .split(" ")
    .map((token) => token.replace(/\.+$/g, ""))
    .filter(Boolean);
}

/** Her iki dilin durak kelimeleri; ilan dili belge diliyle aynı olmak zorunda değil. */
export const allStopWords = new Set([...stopWords.tr, ...stopWords.en].map(normalizeText));
