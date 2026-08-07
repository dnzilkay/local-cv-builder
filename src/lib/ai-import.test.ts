import { describe, expect, it } from "vitest";
import { AI_IMPORT_TEMPLATE, buildAiImportPrompt } from "@/lib/ai-import";
import { extractJsonObject, importJsonResumeText } from "@/lib/json-resume";
import { resumeDocumentSchema } from "@/lib/resume-schema";

describe("extractJsonObject", () => {
  it("returns a bare JSON object unchanged", () => {
    expect(extractJsonObject('{"a":1}')).toBe('{"a":1}');
  });

  it("unwraps a ```json fenced block", () => {
    const fenced = 'İşte sonuç:\n```json\n{"a":1}\n```\nUmarım işine yarar.';
    expect(extractJsonObject(fenced)).toBe('{"a":1}');
  });

  it("unwraps an unlabeled ``` fence", () => {
    expect(extractJsonObject('```\n{"a":1}\n```')).toBe('{"a":1}');
  });

  it("strips leading and trailing prose around a raw object", () => {
    const noisy = 'Elbette, buyur:\n{"a":1}\nBaşka bir şey lazım olursa söyle.';
    expect(extractJsonObject(noisy)).toBe('{"a":1}');
  });

  it("keeps the innermost braces of a nested object", () => {
    const nested = '{"basics":{"name":"Ada"}}';
    expect(extractJsonObject(nested)).toBe(nested);
  });
});

describe("importJsonResumeText", () => {
  it("imports fenced AI output into an editable document", () => {
    const output = [
      "Tabii, işte JSON çıktısı:",
      "```json",
      JSON.stringify({
        basics: { name: "Ada Yılmaz", label: "Backend Engineer", email: "ada@example.com" },
        work: [{ name: "Acme", position: "Engineer", startDate: "2022-04", highlights: ["Ölçekledi"] }],
      }),
      "```",
    ].join("\n");

    const document = importJsonResumeText(output, "tr");
    expect(resumeDocumentSchema.safeParse(document).success).toBe(true);
    expect(document.header.fullName).toBe("Ada Yılmaz");
    expect(document.targetRole).toBe("Backend Engineer");
  });

  it("rejects empty pasted text with a clear message", () => {
    expect(() => importJsonResumeText("   ", "tr")).toThrow("boş");
  });

  it("rejects text without any importable content", () => {
    expect(() => importJsonResumeText("Merhaba, nasılsın?", "tr")).toThrow();
  });
});

describe("AI import template", () => {
  it("is itself a valid, importable JSON Resume", () => {
    const document = importJsonResumeText(JSON.stringify(AI_IMPORT_TEMPLATE), "tr");
    expect(resumeDocumentSchema.safeParse(document).success).toBe(true);
  });

  it("builds a prompt that embeds the template and a CV placeholder", () => {
    const prompt = buildAiImportPrompt("tr");
    expect(prompt).toContain('"$schema"');
    expect(prompt).toContain("Çevireceğin CV metni:");
    // İngilizce istem de İngilizce yönergeyle üretilmeli.
    expect(buildAiImportPrompt("en")).toContain("The CV text to convert:");
  });
});
