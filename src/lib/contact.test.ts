import { describe, expect, it } from "vitest";
import { resolveContactHref } from "@/lib/contact";
import type { ContactField } from "@/types/resume";

const field = (patch: Partial<ContactField>): ContactField => ({
  id: "contact",
  label: "",
  value: "",
  href: "",
  visible: true,
  ...patch,
});

describe("contact links", () => {
  it("derives email, phone and web links from their visible values", () => {
    expect(resolveContactHref(field({ label: "E-posta", value: "ada@example.com" }))).toBe("mailto:ada@example.com");
    expect(resolveContactHref(field({ label: "Telefon", value: "+90 555 000 00 00" }))).toBe("tel:+905550000000");
    expect(resolveContactHref(field({ label: "LinkedIn", value: "linkedin.com/in/ada" }))).toBe("https://linkedin.com/in/ada");
  });

  it("lets the user disable or override an inferred link", () => {
    expect(resolveContactHref(field({ value: "ada@example.com", linkMode: "none" }))).toBeNull();
    expect(resolveContactHref(field({ href: "example.com/profile", linkMode: "custom" }))).toBe("https://example.com/profile");
  });

  it("does not turn ordinary text into a link", () => {
    expect(resolveContactHref(field({ label: "Konum", value: "İstanbul, Türkiye" }))).toBeNull();
  });
});
