import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { clearAllLocalData, getProfile, listDocuments, listProfiles } from "@/lib/db";
import { createSampleDocument } from "@/lib/defaults";
import { startFromContent } from "@/lib/onboarding";

describe("startFromContent — her yol profile akar", () => {
  beforeEach(async () => {
    await clearAllLocalData();
  });

  it("içeriği önce profile kaydeder, sonra ondan bir CV türetir", async () => {
    const source = createSampleDocument("tr");
    const { profile, cv } = await startFromContent(source, "Yazılım");

    expect(profile.name).toBe("Yazılım");
    expect(await getProfile(profile.id)).not.toBeNull();
    expect((await listProfiles())).toHaveLength(1);
    expect((await listDocuments())).toHaveLength(1);

    // CV, profilden türer ama bağımsız bir kayıttır (anlık kopya modeli).
    expect(cv.id).not.toBe(profile.document.id);
    expect(cv.blocks.map((block) => block.id)).not.toEqual(
      profile.document.blocks.map((block) => block.id),
    );
  });

  it("türetilen CV'yi düzenlemek profili etkilemez", async () => {
    const { profile, cv } = await startFromContent(createSampleDocument("en"), "Design");

    cv.blocks[0].visible = false;
    expect(profile.document.blocks[0].visible).toBe(true);
  });
});
