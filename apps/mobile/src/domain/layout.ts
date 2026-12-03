import { type SkinId, isSkinId } from "./skins.js";

/** Every pad element the layout editor can move, resize or hide. */
export const CONTROL_IDS = [
  "dpad",
  "stickL",
  "stickR",
  "l3",
  "r3",
  "l1",
  "l2",
  "r1",
  "r2",
  "a",
  "b",
  "x",
  "y",
  "select",
  "start",
  "emblem",
  "status",
  "settings",
  "disconnect",
] as const;

export type ControlId = (typeof CONTROL_IDS)[number];

export const CONTROL_LABELS: Record<ControlId, string> = {
  dpad: "D-pad",
  stickL: "Left stick",
  stickR: "Right stick",
  l3: "L3",
  r3: "R3",
  l1: "L1",
  l2: "L2",
  r1: "R1",
  r2: "R2",
  a: "A",
  b: "B",
  x: "X",
  y: "Y",
  select: "Select",
  start: "Start",
  emblem: "Find PC",
  status: "Status",
  settings: "Settings",
  disconnect: "Disconnect",
};

export interface ControlLayout {
  /** Horizontal offset as a fraction of the viewport's short side. */
  dx: number;
  /** Vertical offset as a fraction of the viewport's short side. */
  dy: number;
  scale: number;
  hidden: boolean;
}

export type ControlOverride = Partial<ControlLayout>;
export type SkinLayout = Partial<Record<ControlId, ControlOverride>>;
export type SkinLayouts = Partial<Record<SkinId, SkinLayout>>;

/** Bumped when the stored shape changes; layouts from another version are discarded. */
export const LAYOUT_VERSION = 1;

export const LAYOUT_LIMITS = {
  dx: { min: -2.5, max: 2.5 },
  dy: { min: -1, max: 1 },
  scale: { min: 0.5, max: 2 },
} as const;

export const SCALE_STEP = 0.1;

export const DEFAULT_CONTROL_LAYOUT: Readonly<ControlLayout> = { dx: 0, dy: 0, scale: 1, hidden: false };

const HIDDEN: ControlOverride = { hidden: true };

/** What a skin changes before the user touches anything. */
export const SKIN_DEFAULT_LAYOUTS: Partial<Record<SkinId, SkinLayout>> = {
  // Classic two-button pad: no sticks, shoulders, X/Y or centre emblem.
  retro8: {
    stickL: HIDDEN,
    stickR: HIDDEN,
    l3: HIDDEN,
    r3: HIDDEN,
    l1: HIDDEN,
    l2: HIDDEN,
    r1: HIDDEN,
    r2: HIDDEN,
    x: HIDDEN,
    y: HIDDEN,
    emblem: HIDDEN,
  },
};

/** The tools that leave the pad; hiding them would lock the user out. */
const NEVER_HIDDEN: ReadonlySet<ControlId> = new Set<ControlId>(["settings", "disconnect"]);

export function canHide(id: ControlId): boolean {
  return !NEVER_HIDDEN.has(id);
}

export function isControlId(value: unknown): value is ControlId {
  return CONTROL_IDS.some((id) => id === value);
}

function skinDefault(skin: SkinId, id: ControlId): ControlLayout {
  return { ...DEFAULT_CONTROL_LAYOUT, ...SKIN_DEFAULT_LAYOUTS[skin]?.[id] };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function clampNumber(value: unknown, range: { min: number; max: number }): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  const clamped = Math.min(range.max, Math.max(range.min, value));
  // Four decimals is far below a pixel and keeps the stored JSON short.
  return Math.round(clamped * 1e4) / 1e4;
}

/** Keeps the valid fields of an untrusted override, clamped; invalid ones are dropped. */
function sanitize(id: ControlId, value: Record<string, unknown>): ControlOverride {
  const override: ControlOverride = {};
  const dx = clampNumber(value.dx, LAYOUT_LIMITS.dx);
  const dy = clampNumber(value.dy, LAYOUT_LIMITS.dy);
  const scale = clampNumber(value.scale, LAYOUT_LIMITS.scale);
  if (dx !== undefined) override.dx = dx;
  if (dy !== undefined) override.dy = dy;
  if (scale !== undefined) override.scale = scale;
  if (typeof value.hidden === "boolean" && canHide(id)) override.hidden = value.hidden;
  return override;
}

/** Removes fields equal to the skin default, so only real changes are stored. */
function prune(skin: SkinId, id: ControlId, override: ControlOverride): ControlOverride | undefined {
  const base = skinDefault(skin, id);
  const pruned: ControlOverride = {};
  if (override.dx !== undefined && override.dx !== base.dx) pruned.dx = override.dx;
  if (override.dy !== undefined && override.dy !== base.dy) pruned.dy = override.dy;
  if (override.scale !== undefined && override.scale !== base.scale) pruned.scale = override.scale;
  if (override.hidden !== undefined && override.hidden !== base.hidden) pruned.hidden = override.hidden;
  return Object.keys(pruned).length > 0 ? pruned : undefined;
}

/** Skin defaults with the user's overrides on top, for every control. */
export function resolveLayout(skin: SkinId, layouts: SkinLayouts): Record<ControlId, ControlLayout> {
  const user = layouts[skin];
  const resolved = {} as Record<ControlId, ControlLayout>;
  for (const id of CONTROL_IDS) resolved[id] = { ...skinDefault(skin, id), ...user?.[id] };
  return resolved;
}

function withControl(layouts: SkinLayouts, skin: SkinId, id: ControlId, override: ControlOverride | undefined): SkinLayouts {
  const skinLayout: SkinLayout = { ...layouts[skin] };
  if (override) skinLayout[id] = override;
  else delete skinLayout[id];
  const next: SkinLayouts = { ...layouts };
  if (Object.keys(skinLayout).length > 0) next[skin] = skinLayout;
  else delete next[skin];
  return next;
}

/** Returns new layouts with `patch` applied to one control of one skin. */
export function setControlLayout(layouts: SkinLayouts, skin: SkinId, id: ControlId, patch: ControlOverride): SkinLayouts {
  const merged = { ...layouts[skin]?.[id], ...sanitize(id, { ...patch }) };
  return withControl(layouts, skin, id, prune(skin, id, merged));
}

export function resetControlLayout(layouts: SkinLayouts, skin: SkinId, id: ControlId): SkinLayouts {
  return withControl(layouts, skin, id, undefined);
}

/** Drops the user's overrides for one skin; the skin's own defaults remain. */
export function resetSkinLayout(layouts: SkinLayouts, skin: SkinId): SkinLayouts {
  const next: SkinLayouts = { ...layouts };
  delete next[skin];
  return next;
}

/** Restores persisted layouts; unknown skins, controls and invalid fields are dropped one by one. */
export function parseLayouts(value: unknown): SkinLayouts {
  const layouts: SkinLayouts = {};
  if (!isRecord(value)) return layouts;
  for (const [skin, storedSkin] of Object.entries(value)) {
    if (!isSkinId(skin) || !isRecord(storedSkin)) continue;
    const skinLayout: SkinLayout = {};
    for (const [id, storedControl] of Object.entries(storedSkin)) {
      if (!isControlId(id) || !isRecord(storedControl)) continue;
      const override = prune(skin, id, sanitize(id, storedControl));
      if (override) skinLayout[id] = override;
    }
    if (Object.keys(skinLayout).length > 0) layouts[skin] = skinLayout;
  }
  return layouts;
}

const toVmin = (fraction: number): string => `${Math.round(fraction * 1e4) / 100}vmin`;

/**
 * Inline style for a control. Uses the individual `translate` / `scale`
 * properties, which compose with whatever `transform` a skin already applies
 * (pressed states, clip shapes), so an untouched control gets no style at all.
 */
export function layoutStyle(layout: ControlLayout): { translate?: string; scale?: string } {
  const style: { translate?: string; scale?: string } = {};
  if (layout.dx !== 0 || layout.dy !== 0) style.translate = `${toVmin(layout.dx)} ${toVmin(layout.dy)}`;
  if (layout.scale !== 1) style.scale = String(layout.scale);
  return style;
}
