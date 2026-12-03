import { describe, expect, it } from "vitest";
import { LAYOUT_LIMITS } from "../src/domain/layout.js";
import { dragOffset, pickControl, stepScale, toolbarPlacement } from "../src/domain/layoutEditor.js";

const viewport = { width: 800, height: 360 };

describe("pickControl", () => {
  const targets = [
    { id: "stickL", rect: { left: 100, top: 100, width: 100, height: 100 } },
    { id: "l3", rect: { left: 130, top: 170, width: 40, height: 20 } },
    { id: "a", rect: { left: 600, top: 200, width: 50, height: 50 } },
  ];

  it("returns the control under the point", () => {
    expect(pickControl(targets, { x: 610, y: 210 })).toBe("a");
    expect(pickControl(targets, { x: 110, y: 110 })).toBe("stickL");
  });

  it("prefers the smallest control when several overlap", () => {
    expect(pickControl(targets, { x: 150, y: 180 })).toBe("l3");
    expect(pickControl([...targets].reverse(), { x: 150, y: 180 })).toBe("l3");
  });

  it("returns null on empty space", () => {
    expect(pickControl(targets, { x: 400, y: 20 })).toBeNull();
    expect(pickControl([], { x: 0, y: 0 })).toBeNull();
  });
});

describe("dragOffset", () => {
  it("converts the pointer travel to fractions of the short side", () => {
    const next = dragOffset({ dx: 0.1, dy: 0 }, { x: 36, y: -18 }, { x: 400, y: 180 }, viewport);
    expect(next.dx).toBeCloseTo(0.2);
    expect(next.dy).toBeCloseTo(-0.05);
  });

  it("uses the short side in portrait too", () => {
    const next = dragOffset({ dx: 0, dy: 0 }, { x: 36, y: 0 }, { x: 180, y: 400 }, { width: 360, height: 800 });
    expect(next.dx).toBeCloseTo(0.1);
  });

  it("keeps the control's centre on screen", () => {
    const right = dragOffset({ dx: 0, dy: 0 }, { x: 5000, y: 0 }, { x: 400, y: 180 }, viewport);
    expect(400 + right.dx * 360).toBeLessThan(800);
    expect(400 + right.dx * 360).toBeGreaterThan(760);
    const topLeft = dragOffset({ dx: 0, dy: 0 }, { x: -5000, y: -5000 }, { x: 400, y: 180 }, viewport);
    expect(400 + topLeft.dx * 360).toBeGreaterThan(0);
    expect(180 + topLeft.dy * 360).toBeGreaterThan(0);
    expect(180 + topLeft.dy * 360).toBeLessThan(40);
  });
});

describe("stepScale", () => {
  it("steps by a tenth without float noise", () => {
    expect(stepScale(1, 1)).toBe(1.1);
    expect(stepScale(1.1, 1)).toBe(1.2);
    expect(stepScale(1, -1)).toBe(0.9);
  });

  it("stops at the limits", () => {
    expect(stepScale(LAYOUT_LIMITS.scale.max, 1)).toBe(LAYOUT_LIMITS.scale.max);
    expect(stepScale(LAYOUT_LIMITS.scale.min, -1)).toBe(LAYOUT_LIMITS.scale.min);
  });
});

describe("toolbarPlacement", () => {
  it("sits at the top with nothing selected", () => {
    expect(toolbarPlacement(null, viewport)).toBe("top");
  });

  it("moves away from the selected control", () => {
    expect(toolbarPlacement({ left: 300, top: 10, width: 100, height: 60 }, viewport)).toBe("bottom");
    expect(toolbarPlacement({ left: 300, top: 260, width: 100, height: 60 }, viewport)).toBe("top");
  });
});
