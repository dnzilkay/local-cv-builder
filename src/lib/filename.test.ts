import { describe, expect, it } from "vitest";
import { createSampleDocument } from "@/lib/defaults";
import { createPdfFilename, slugifyFilename } from "@/lib/filename";

describe("PDF filename", () => {
  it("normalizes Turkish characters and unsafe separators", () => {
    expect(slugifyFilename("Ada Yılmaz / Front-end")).toBe("Ada_Yilmaz_Front_end");
  });

  it("uses name, role, locale and CV suffix", () => {
    const document = createSampleDocument("tr");
    expect(createPdfFilename(document)).toBe("Ada_Yilmaz_Yazilim_Muhendisi_TR_CV.pdf");
  });
});
