import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { clearAllLocalData, getDocument, saveDocument } from "@/lib/db";
import { createBlankDocument } from "@/lib/defaults";
import { resumeDocumentSchema } from "@/lib/resume-schema";
import {
  advanceWizard,
  retreatWizard,
  setWizardPosition,
  startWizard,
  WIZARD_COMPLETION_STEP,
} from "@/lib/wizard";

describe("CV sihirbazı iskeleti", () => {
  beforeEach(async () => {
    await clearAllLocalData();
  });

  it("bütün adımlar boş geçildiğinde geçerli bir belge üretir", () => {
    let document = startWizard(createBlankDocument("tr"));
    for (let step = 0; step < WIZARD_COMPLETION_STEP; step += 1) {
      document = advanceWizard(document);
    }

    expect(document.wizard).toMatchObject({ step: 8, completed: true });
    expect(resumeDocumentSchema.safeParse(document).success).toBe(true);
  });

  it("ileri-geri-ileri gezinirken belge verisini korur", () => {
    const started = startWizard(createBlankDocument("tr"));
    const withName = {
      ...started,
      header: { ...started.header, fullName: "Deniz İlkay" },
    };

    const result = advanceWizard(retreatWizard(advanceWizard(withName)));

    expect(result.header.fullName).toBe("Deniz İlkay");
    expect(result.wizard?.step).toBe(1);
  });

  it("kaydedilen adım ve panelden devam eder", async () => {
    const draft = setWizardPosition(startWizard(createBlankDocument("tr")), 3, 2);
    await saveDocument(draft);

    const restored = await getDocument(draft.id);

    expect(restored?.wizard).toMatchObject({ step: 3, panel: 2, completed: false });
  });
});
