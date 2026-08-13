import { describe, expect, it } from "vitest";
import { contactDisplayValue, contactIconKind, resolveContactHref } from "@/lib/contact";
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
    expect(resolveContactHref(field({ label: "E-posta", value: "deniz@example.com" }))).toBe("mailto:deniz@example.com");
    expect(resolveContactHref(field({ label: "Telefon", value: "+90 555 000 00 00" }))).toBe("tel:+905550000000");
    expect(resolveContactHref(field({ label: "LinkedIn", value: "linkedin.com/in/deniz" }))).toBe("https://linkedin.com/in/deniz");
  });

  it("lets the user disable or override an inferred link", () => {
    expect(resolveContactHref(field({ value: "deniz@example.com", linkMode: "none" }))).toBeNull();
    expect(resolveContactHref(field({ href: "example.com/profile", linkMode: "custom" }))).toBe("https://example.com/profile");
  });

  it("does not turn ordinary text into a link", () => {
    expect(resolveContactHref(field({ label: "Konum", value: "İstanbul, Türkiye" }))).toBeNull();
  });

  it("selects stable icons for known contact types", () => {
    expect(contactIconKind(field({ label: "E-posta", value: "deniz@example.com" }))).toBe("email");
    expect(contactIconKind(field({ label: "Telefon", value: "+90 555 000 00 00" }))).toBe("phone");
    expect(contactIconKind(field({ label: "Konum", value: "İstanbul" }))).toBe("location");
    expect(contactIconKind(field({ label: "Profil", value: "linkedin.com/in/deniz" }))).toBe("linkedin");
    expect(contactIconKind(field({ label: "Kod", href: "https://github.com/deniz" }))).toBe("github");
    expect(contactIconKind(field({ label: "Portfolyo", value: "ada.dev" }))).toBe("web");
  });

  it("keeps an explicitly selected field type ahead of value inference", () => {
    expect(contactIconKind(field({ label: "Web sitesi", value: "deniz@example.com" }))).toBe("web");
    expect(contactIconKind(field({ label: "Telefon", value: "deniz@example.com" }))).toBe("phone");
    expect(resolveContactHref(field({ label: "Web sitesi", value: "deniz@example.com" }))).toBeNull();
  });

  it("shortens profile addresses to the handle once an icon carries the platform", () => {
    const linkedin = field({ label: "LinkedIn", value: "https://www.linkedin.com/in/denizilkay/" });
    const github = field({ label: "GitHub", value: "github.com/dnzilkay" });

    expect(contactDisplayValue(linkedin, true)).toBe("denizilkay");
    expect(contactDisplayValue(github, true)).toBe("dnzilkay");
    // Kısaltma yalnızca görünen metindedir; bağlantı adresi olduğu gibi kalır.
    expect(resolveContactHref(linkedin)).toBe("https://www.linkedin.com/in/denizilkay/");
  });

  it("keeps the full address when no icon says which platform it is", () => {
    const linkedin = field({ label: "LinkedIn", value: "linkedin.com/in/denizilkay" });
    expect(contactDisplayValue(linkedin, false)).toBe("linkedin.com/in/denizilkay");
  });

  it("leaves other contact types and unexpected profile paths untouched", () => {
    expect(contactDisplayValue(field({ label: "E-posta", value: "deniz@example.com" }), true)).toBe(
      "deniz@example.com",
    );
    expect(contactDisplayValue(field({ label: "Portfolyo", value: "ada.dev" }), true)).toBe("ada.dev");
    // Beklenmedik bir yol yapısı kırpılmaz: kullanıcının yazdığı değer korunur.
    expect(
      contactDisplayValue(field({ label: "LinkedIn", value: "linkedin.com/in/deniz/detail/photo" }), true),
    ).toBe("linkedin.com/in/deniz/detail/photo");
  });
});
