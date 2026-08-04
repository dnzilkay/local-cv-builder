import { describe, expect, it } from "vitest";
import { proficiencyLevel } from "@/lib/proficiency";

describe("dil seviyesi çözümleme", () => {
  it("Türkçe ve İngilizce yazımları aynı kademeye getirir", () => {
    expect(proficiencyLevel("Ana dil")).toBe(5);
    expect(proficiencyLevel("Native")).toBe(5);
    expect(proficiencyLevel("İleri")).toBe(4);
    expect(proficiencyLevel("Advanced")).toBe(4);
    expect(proficiencyLevel("Orta")).toBe(3);
    expect(proficiencyLevel("Başlangıç")).toBe(1);
  });

  it("Avrupa dil çerçevesi kodlarını tanır", () => {
    expect(proficiencyLevel("C2")).toBe(5);
    expect(proficiencyLevel("c1")).toBe(4);
    expect(proficiencyLevel("B1")).toBe(3);
    expect(proficiencyLevel("A1")).toBe(1);
  });

  it("seviye olmayan değerde çubuk istemez", () => {
    // Sertifikalarda `detail` kurum adı, yayınlarda dergi adı oluyor.
    expect(proficiencyLevel("IAAP")).toBeNull();
    expect(proficiencyLevel("Boğaziçi Üniversitesi")).toBeNull();
    expect(proficiencyLevel("")).toBeNull();
    expect(proficiencyLevel("   ")).toBeNull();
  });
});
