import { describe, expect, it } from "vitest";
import { createSampleDocument } from "@/lib/defaults";
import {
  createJsonResumeFilename,
  exportJsonResume,
  importJsonResume,
} from "@/lib/json-resume";
import { resumeDocumentSchema } from "@/lib/resume-schema";

const decode = (bytes: Uint8Array) => JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;

describe("JSON Resume compatibility", () => {
  it("exports standard sections and preserves local-only layout in an allowed extension", () => {
    const source = createSampleDocument("en");
    const exported = decode(exportJsonResume(source));

    expect(exported.$schema).toBe(
      "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    );
    expect(exported.basics).toMatchObject({
      name: "Deniz İlkay",
      label: "Full-Stack Software Developer",
      email: "dnzilkay1@gmail.com",
    });
    expect(exported.work).toHaveLength(2);
    expect(exported.education).toHaveLength(1);
    expect(exported.skills).toHaveLength(2);
    expect(exported.projects).toHaveLength(2);
    expect(exported.languages).toHaveLength(2);
    expect(exported["x-local-cv-builder"]).toMatchObject({ version: 1, document: { id: source.id } });

    const firstWork = (exported.work as Array<Record<string, unknown>>)[0];
    expect(firstWork.startDate).toBeUndefined();
    expect(firstWork["x-startDateText"]).toBe("Nov 2025");
  });

  it("round-trips its own export without losing content or design", () => {
    const source = createSampleDocument("tr");
    const restored = importJsonResume(exportJsonResume(source), "en");

    expect(restored.id).not.toBe(source.id);
    expect(restored.locale).toBe("tr");
    expect(restored.title).toBe(source.title);
    expect(restored.header).toEqual(source.header);
    expect(restored.blocks).toEqual(source.blocks);
    expect(restored.theme).toEqual(source.theme);
    expect(restored.page).toEqual(source.page);
  });

  it("imports a standard third-party JSON Resume into editable blocks", () => {
    const external = {
      $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
      basics: {
        name: "Jane Doe",
        label: "Platform Engineer",
        email: "jane@example.com",
        phone: "+1 555 000 0000",
        summary: "I build reliable platforms.",
        location: { city: "Berlin", countryCode: "DE" },
        profiles: [{ network: "GitHub", username: "janedoe", url: "https://github.com/janedoe" }],
      },
      work: [{ name: "Acme", position: "Engineer", startDate: "2022-04", highlights: ["Built a platform"] }],
      education: [{ institution: "TU Berlin", studyType: "M.Sc.", area: "Computer Science" }],
      skills: [{ name: "Cloud", level: "Advanced", keywords: ["Kubernetes", "AWS"] }],
      languages: [{ language: "English", fluency: "Fluent" }],
      projects: [{ name: "Control Plane", description: "Internal developer platform", keywords: ["Go"] }],
    };

    const imported = importJsonResume(new TextEncoder().encode(JSON.stringify(external)), "en");
    const validation = resumeDocumentSchema.safeParse(imported);
    expect(validation.success, validation.success ? undefined : JSON.stringify(validation.error.issues)).toBe(true);

    expect(imported).toMatchObject({ title: "Platform Engineer Resume", targetRole: "Platform Engineer" });
    expect(imported.header.fullName).toBe("Jane Doe");
    expect(imported.header.fields.map((field) => field.label)).toEqual([
      "Email", "Phone", "Location", "GitHub",
    ]);
    expect(imported.blocks.map((block) => block.title)).toEqual([
      "Professional Summary", "Experience", "Education", "Projects", "Skills", "Languages",
    ]);
    expect(imported.blocks.find((block) => block.title === "Experience")?.content).toMatchObject({
      kind: "timeline",
      items: [{ organization: "Acme", startDate: "2022-04" }],
    });
  });

  it("rejects empty, malformed and structurally invalid files", () => {
    expect(() => importJsonResume(new Uint8Array(), "tr")).toThrow("boş");
    expect(() => importJsonResume(new TextEncoder().encode("{"), "tr")).toThrow("geçerli JSON değil");
    expect(() => importJsonResume(new TextEncoder().encode("{}"), "tr")).toThrow("içe aktarılabilir");
    expect(() => importJsonResume(new TextEncoder().encode(JSON.stringify({ work: "invalid" })), "tr"))
      .toThrow("geçerli bir JSON Resume");
  });

  it("creates the conventional resume.json filename", () => {
    expect(createJsonResumeFilename("Backend Engineer CV")).toBe("Backend_Engineer_CV.resume.json");
  });
});
