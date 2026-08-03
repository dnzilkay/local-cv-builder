import { describe, expect, it } from "vitest";
import { edgeScrollDelta } from "@/components/editor/useDragSort";

describe("touch drag auto-scroll", () => {
  it("does not scroll away from viewport edges", () => {
    expect(edgeScrollDelta(400, 0, 800)).toBe(0);
  });

  it("scrolls up near the top edge and down near the bottom edge", () => {
    expect(edgeScrollDelta(20, 0, 800)).toBeLessThan(0);
    expect(edgeScrollDelta(780, 0, 800)).toBeGreaterThan(0);
  });

  it("caps the scroll step when the pointer leaves the viewport", () => {
    expect(edgeScrollDelta(-100, 0, 800)).toBe(-14);
    expect(edgeScrollDelta(900, 0, 800)).toBe(14);
  });
});
