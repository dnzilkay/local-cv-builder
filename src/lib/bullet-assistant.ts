import type { Locale } from "@/types/resume";

export const ACTION_VERBS: Record<Locale, readonly string[]> = {
  tr: ["Geliştirdim", "İyileştirdim", "Otomatikleştirdim", "Yönettim", "Azalttım", "Artırdım"],
  en: ["Built", "Improved", "Automated", "Led", "Reduced", "Increased"],
};

/** Kullanıcı bir fiile tıkladığında mevcut maddeleri koruyup yeni bir başlangıç ekler. */
export function appendBulletStarter(highlights: string[], verb: string) {
  const starter = `${verb.trim()} `;
  if (!starter.trim()) return highlights;
  if (highlights.length > 0 && !highlights.at(-1)?.trim()) {
    return highlights.map((line, index) => (index === highlights.length - 1 ? starter : line));
  }
  return [...highlights, starter];
}
