import {
  Award,
  BadgeCheck,
  ChartColumn,
  Handshake,
  Lightbulb,
  Rocket,
  ShieldCheck,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { isAchievementIconId, type AchievementIconId } from "@/lib/achievement-icons";

const ICONS: Record<AchievementIconId, LucideIcon> = {
  trophy: Trophy,
  "trending-up": TrendingUp,
  "chart-column": ChartColumn,
  target: Target,
  rocket: Rocket,
  zap: Zap,
  users: Users,
  handshake: Handshake,
  lightbulb: Lightbulb,
  "shield-check": ShieldCheck,
  "badge-check": BadgeCheck,
  award: Award,
};

/**
 * Kart ikonu. Tanınmayan bir kimlik hiç çizilmez: listeden çıkarılmış bir ikonu
 * taşıyan eski belge, bozuk bir sayfa yerine ikonsuz bir kart gösterir.
 *
 * `data-vector-icon` işareti PDF tarafı içindir; çizim oradan bu SVG'nin
 * yollarını okuyup vektör olarak yeniden çizer, görselleştirmeyi ikiye ayırmaz.
 */
export function AchievementIcon({ id }: { id: string }) {
  if (!isAchievementIconId(id)) return null;
  const Icon = ICONS[id];
  return (
    <span className="cv-achievement-icon" data-vector-icon={id} aria-hidden="true">
      <Icon />
    </span>
  );
}
