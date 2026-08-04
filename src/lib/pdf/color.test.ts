import { describe, expect, it } from "vitest";
import { parseColorWithAlpha } from "@/lib/pdf/line-boxes";

describe("hesaplanmış CSS rengini okuma", () => {
  it("rgb ve rgba biçimlerini okur", () => {
    expect(parseColorWithAlpha("rgb(255, 0, 128)")).toEqual({ r: 1, g: 0, b: 128 / 255, a: 1 });
    expect(parseColorWithAlpha("rgba(0, 0, 0, 0.5)")).toMatchObject({ r: 0, g: 0, b: 0, a: 0.5 });
  });

  it("color-mix'in ürettiği color(srgb …) biçimini okur", () => {
    // Bu biçim tanınmadığında dolgu önizlemede görünüp PDF'te kayboluyordu.
    const parsed = parseColorWithAlpha("color(srgb 0.0588235 0.462745 0.431373)");
    expect(parsed).not.toBeNull();
    expect(parsed!.r).toBeCloseTo(0.0588, 3);
    expect(parsed!.g).toBeCloseTo(0.4627, 3);
    expect(parsed!.b).toBeCloseTo(0.4314, 3);
    expect(parsed!.a).toBe(1);
  });

  it("color(srgb …) içindeki alfayı okur", () => {
    expect(parseColorWithAlpha("color(srgb 1 1 1 / 0.12)")).toMatchObject({ r: 1, g: 1, b: 1, a: 0.12 });
  });

  it("tanımadığı renk uzayında dolgu üretmez", () => {
    expect(parseColorWithAlpha("oklch(0.7 0.1 200)")).toBeNull();
    expect(parseColorWithAlpha("none")).toBeNull();
  });
});
