import { describe, expect, it } from "vitest";
import {
  achievementIconLabel,
  ACHIEVEMENT_ICON_IDS,
  isAchievementIconId,
} from "@/lib/achievement-icons";

describe("öne çıkanlar ikonları", () => {
  it("her ikonun iki dilde adı vardır", () => {
    for (const id of ACHIEVEMENT_ICON_IDS) {
      expect(achievementIconLabel(id, "tr"), id).toBeTruthy();
      expect(achievementIconLabel(id, "en"), id).toBeTruthy();
    }
  });

  it("kimlikler benzersizdir", () => {
    expect(new Set(ACHIEVEMENT_ICON_IDS).size).toBe(ACHIEVEMENT_ICON_IDS.length);
  });

  it("tanınmayan kimliği reddeder", () => {
    // Listeden çıkarılmış bir ikonu taşıyan eski belge, doğrulamada düşmek
    // yerine ikonsuz çizilmeli; kontrolün tek yeri burası.
    expect(isAchievementIconId("trophy")).toBe(true);
    expect(isAchievementIconId("")).toBe(false);
    expect(isAchievementIconId("boyle-bir-ikon-yok")).toBe(false);
  });
});
