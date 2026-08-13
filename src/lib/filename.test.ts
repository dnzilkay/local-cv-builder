import { describe, expect, it } from "vitest";
import { createSampleDocument } from "@/lib/defaults";
import { createPdfFilename, slugifyFilename } from "@/lib/filename";

describe("PDF filename", () => {
  it("normalizes Turkish characters and unsafe separators", () => {
    expect(slugifyFilename("Deniz İlkay / Front-end")).toBe("Deniz_Ilkay_Front_end");
  });

  it("uses name, role, locale and CV suffix", () => {
    const document = createSampleDocument("tr");
    expect(createPdfFilename(document)).toBe("Deniz_Ilkay_Yazilim_Gelistirici_TR_CV.pdf");
  });
});
