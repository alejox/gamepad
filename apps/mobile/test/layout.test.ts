import { describe, expect, it } from "vitest";
import {
  CONTROL_IDS,
  DEFAULT_CONTROL_LAYOUT,
  LAYOUT_LIMITS,
  LAYOUT_VERSION,
  type SkinLayouts,
  canHide,
  layoutStyle,
  parseLayouts,
  resetControlLayout,
  resetSkinLayout,
  resolveLayout,
  setControlLayout,
} from "../src/domain/layout.js";
import { defaultSettings, parseStoredSettings } from "../src/domain/settings.js";

const RETRO8_HIDDEN = ["stickL", "stickR", "l3", "r3", "l1", "l2", "r1", "r2", "x", "y", "emblem"];

describe("resolveLayout", () => {
  it("gives every control the neutral layout on a skin without defaults", () => {
    const layout = resolveLayout("pro", {});
    expect(Object.keys(layout).sort()).toEqual([...CONTROL_IDS].sort());
    for (const id of CONTROL_IDS) expect(layout[id]).toEqual(DEFAULT_CONTROL_LAYOUT);
  });

  it("hides the controls the retro8 skin does not have", () => {
    const layout = resolveLayout("retro8", {});
    expect(CONTROL_IDS.filter((id) => layout[id].hidden)).toEqual(CONTROL_IDS.filter((id) => RETRO8_HIDDEN.includes(id)));
    expect(layout.a).toEqual(DEFAULT_CONTROL_LAYOUT);
  });

  it("merges user overrides over the skin default, field by field", () => {
    const layouts: SkinLayouts = { retro8: { x: { hidden: false, scale: 1.5 }, y: { dx: 0.1 } }, pro: { a: { hidden: true } } };
    const layout = resolveLayout("retro8", layouts);
    expect(layout.x).toEqual({ dx: 0, dy: 0, scale: 1.5, hidden: false });
    expect(layout.y).toEqual({ dx: 0.1, dy: 0, scale: 1, hidden: true });
    expect(layout.a.hidden).toBe(false);
  });
});

describe("setControlLayout", () => {
  it("stores only the fields that differ from the skin default", () => {
    const layouts = setControlLayout({}, "pro", "a", { dx: 0.1, dy: 0, scale: 1, hidden: false });
    expect(layouts).toEqual({ pro: { a: { dx: 0.1 } } });
  });

  it("does not mutate its input", () => {
    const before: SkinLayouts = { pro: { a: { dx: 0.1 } } };
    setControlLayout(before, "pro", "a", { dy: 0.2 });
    expect(before).toEqual({ pro: { a: { dx: 0.1 } } });
  });

  it("keeps earlier fields when patching another one", () => {
    const layouts = setControlLayout({ pro: { a: { dx: 0.1 } } }, "pro", "a", { scale: 1.2 });
    expect(layouts).toEqual({ pro: { a: { dx: 0.1, scale: 1.2 } } });
  });

  it("clamps offsets and scale", () => {
    const layouts = setControlLayout({}, "pro", "b", { dx: 99, dy: -99, scale: 50 });
    expect(layouts.pro?.b).toEqual({ dx: LAYOUT_LIMITS.dx.max, dy: LAYOUT_LIMITS.dy.min, scale: LAYOUT_LIMITS.scale.max });
    expect(setControlLayout({}, "pro", "b", { scale: 0.01 }).pro?.b).toEqual({ scale: LAYOUT_LIMITS.scale.min });
  });

  it("drops the entry and the skin once everything is back to default", () => {
    const moved = setControlLayout({}, "pro", "a", { dx: 0.1 });
    expect(setControlLayout(moved, "pro", "a", { dx: 0 })).toEqual({});
  });

  it("stores hidden:false to show a control the skin hides by default", () => {
    const shown = setControlLayout({}, "retro8", "x", { hidden: false });
    expect(shown).toEqual({ retro8: { x: { hidden: false } } });
    expect(setControlLayout(shown, "retro8", "x", { hidden: true })).toEqual({});
  });

  it("never hides the settings and disconnect tools", () => {
    expect(canHide("settings")).toBe(false);
    expect(canHide("disconnect")).toBe(false);
    expect(canHide("a")).toBe(true);
    expect(setControlLayout({}, "pro", "settings", { hidden: true, dx: 0.2 })).toEqual({ pro: { settings: { dx: 0.2 } } });
    expect(setControlLayout({}, "pro", "disconnect", { hidden: true })).toEqual({});
  });

  it("ignores non-finite numbers", () => {
    expect(setControlLayout({}, "pro", "a", { dx: Number.NaN, scale: Number.POSITIVE_INFINITY })).toEqual({});
  });
});

describe("reset", () => {
  const layouts: SkinLayouts = { pro: { a: { dx: 0.1 }, b: { hidden: true } }, neon: { a: { scale: 1.5 } } };

  it("resets one control", () => {
    expect(resetControlLayout(layouts, "pro", "a")).toEqual({ pro: { b: { hidden: true } }, neon: { a: { scale: 1.5 } } });
    expect(resetControlLayout({ pro: { a: { dx: 0.1 } } }, "pro", "a")).toEqual({});
  });

  it("resets only the given skin", () => {
    expect(resetSkinLayout(layouts, "pro")).toEqual({ neon: { a: { scale: 1.5 } } });
    expect(resolveLayout("retro8", resetSkinLayout({ retro8: { x: { hidden: false } } }, "retro8")).x.hidden).toBe(true);
  });
});

describe("parseLayouts", () => {
  it("returns an empty set for anything that is not an object", () => {
    for (const value of [undefined, null, 3, "x", []]) expect(parseLayouts(value)).toEqual({});
  });

  it("drops unknown skins, unknown controls and invalid fields individually", () => {
    const parsed = parseLayouts({
      "brand-x": { a: { dx: 0.1 } },
      pro: {
        a: { dx: 0.1, dy: "no", scale: null, hidden: "yes" },
        turbo: { dx: 0.1 },
        b: 7,
        x: { hidden: true, extra: 1 },
      },
      neon: "nope",
      geo: { a: {} },
    });
    expect(parsed).toEqual({ pro: { a: { dx: 0.1 }, x: { hidden: true } } });
  });

  it("keeps overrides for the aurora skin, which shows every control by default", () => {
    const layout = resolveLayout("aurora", {});
    for (const id of CONTROL_IDS) expect(layout[id]).toEqual(DEFAULT_CONTROL_LAYOUT);
    expect(parseLayouts({ aurora: { l3: { hidden: true }, dpad: { dx: 0.1 } } })).toEqual({
      aurora: { l3: { hidden: true }, dpad: { dx: 0.1 } },
    });
  });

  it("clamps out-of-range numbers and refuses to hide the tools", () => {
    const parsed = parseLayouts({ pro: { a: { scale: 9, dx: -40 }, settings: { hidden: true }, disconnect: { hidden: true, dy: 0.1 } } });
    expect(parsed).toEqual({
      pro: { a: { scale: LAYOUT_LIMITS.scale.max, dx: LAYOUT_LIMITS.dx.min }, disconnect: { dy: 0.1 } },
    });
  });
});

describe("layouts in stored settings", () => {
  it("defaults to no overrides", () => {
    expect(defaultSettings()).toMatchObject({ layoutVersion: LAYOUT_VERSION, layouts: {} });
  });

  it("loads settings saved before layouts existed without losing anything", () => {
    const old = { skin: "geo", haptics: false, stickDeadzone: 0.2, mouseSensitivity: 2500 };
    expect(parseStoredSettings(JSON.stringify(old))).toMatchObject({ ...old, layoutVersion: LAYOUT_VERSION, layouts: {} });
  });

  it("round-trips layouts through JSON", () => {
    const settings = defaultSettings();
    settings.layouts = setControlLayout(setControlLayout({}, "retro8", "x", { hidden: false }), "pro", "a", { dx: 0.25, scale: 1.3 });
    expect(parseStoredSettings(JSON.stringify(settings))).toEqual(settings);
  });

  it("ignores layouts written by an unknown layout version", () => {
    const stored = { skin: "pro", layoutVersion: LAYOUT_VERSION + 1, layouts: { pro: { a: { dx: 0.1 } } } };
    expect(parseStoredSettings(JSON.stringify(stored))).toMatchObject({ skin: "pro", layoutVersion: LAYOUT_VERSION, layouts: {} });
  });

  it("keeps valid settings when the layouts are corrupt", () => {
    const stored = { skin: "neon", layoutVersion: LAYOUT_VERSION, layouts: "broken" };
    expect(parseStoredSettings(JSON.stringify(stored))).toMatchObject({ skin: "neon", layouts: {} });
  });
});

describe("layoutStyle", () => {
  it("adds nothing for a control at its default place and size", () => {
    expect(layoutStyle(DEFAULT_CONTROL_LAYOUT)).toEqual({});
    expect(layoutStyle({ ...DEFAULT_CONTROL_LAYOUT, hidden: true })).toEqual({});
  });

  it("translates in vmin and scales, independently", () => {
    expect(layoutStyle({ dx: 0.1, dy: -0.05, scale: 1, hidden: false })).toEqual({ translate: "10vmin -5vmin" });
    expect(layoutStyle({ dx: 0, dy: 0, scale: 1.2, hidden: false })).toEqual({ scale: "1.2" });
    expect(layoutStyle({ dx: 0.3333, dy: 0, scale: 0.5, hidden: false })).toEqual({ translate: "33.33vmin 0vmin", scale: "0.5" });
  });
});
