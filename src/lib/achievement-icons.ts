import type { Locale } from "@/types/resume";

/**
 * Öne çıkanlar kartlarında kullanılabilen ikonlar. Liste kasıtlı olarak kısa:
 * kart başına farklı bir ikon seçilebilmesi yeterli, ikon kütüphanesinin
 * tamamını sunmak seçimi zorlaştırır ve sayfayı dağıtır.
 *
 * Kimlikler belgeye yazıldığı için kalıcıdır; bir ikon listeden çıkarılırsa
 * eski belgeler doğrulamadan geçmeye devam eder, yalnızca ikon çizilmez.
 */
export const ACHIEVEMENT_ICON_IDS = [
  "trophy",
  "trending-up",
  "chart-column",
  "target",
  "rocket",
  "zap",
  "users",
  "handshake",
  "lightbulb",
  "shield-check",
  "badge-check",
  "award",
] as const;

export type AchievementIconId = (typeof ACHIEVEMENT_ICON_IDS)[number];

const LABELS: Record<AchievementIconId, { tr: string; en: string }> = {
  trophy: { tr: "Kupa", en: "Trophy" },
  "trending-up": { tr: "Büyüme", en: "Growth" },
  "chart-column": { tr: "Ölçüm", en: "Metrics" },
  target: { tr: "Hedef", en: "Target" },
  rocket: { tr: "Lansman", en: "Launch" },
  zap: { tr: "Hız", en: "Speed" },
  users: { tr: "Ekip", en: "Team" },
  handshake: { tr: "İş birliği", en: "Partnership" },
  lightbulb: { tr: "Fikir", en: "Idea" },
  "shield-check": { tr: "Güvenilirlik", en: "Reliability" },
  "badge-check": { tr: "Kalite", en: "Quality" },
  award: { tr: "Ödül", en: "Award" },
};

export function isAchievementIconId(value: string): value is AchievementIconId {
  return (ACHIEVEMENT_ICON_IDS as readonly string[]).includes(value);
}

export function achievementIconLabel(id: AchievementIconId, locale: Locale) {
  return LABELS[id][locale];
}
