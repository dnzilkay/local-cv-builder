import { describe, expect, it } from "vitest";
import { appendBulletStarter } from "@/lib/bullet-assistant";

describe("experience bullet assistant", () => {
  it("appends a starter without changing existing bullets", () => {
    expect(appendBulletStarter(["Mevcut sonuç"], "İyileştirdim")).toEqual([
      "Mevcut sonuç",
      "İyileştirdim ",
    ]);
  });

  it("uses an existing empty final line instead of creating another blank bullet", () => {
    expect(appendBulletStarter(["Mevcut sonuç", ""], "Built")).toEqual([
      "Mevcut sonuç",
      "Built ",
    ]);
  });
});
