import { LAYOUT_LIMITS, SCALE_STEP } from "./layout.js";

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

/** A dragged control's centre stays this far (fraction of the short side) inside the screen. */
const EDGE_MARGIN = 0.04;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** The control under a point; the smallest wins so L3 can be picked on top of its stick. */
export function pickControl<T>(targets: readonly { id: T; rect: Rect }[], point: Point): T | null {
  let best: { id: T; area: number } | null = null;
  for (const { id, rect } of targets) {
    const inside =
      point.x >= rect.left && point.x <= rect.left + rect.width && point.y >= rect.top && point.y <= rect.top + rect.height;
    if (!inside) continue;
    const area = rect.width * rect.height;
    if (!best || area < best.area) best = { id, area };
  }
  return best ? best.id : null;
}

/**
 * New stored offset for a drag: `start` is the offset when the drag began,
 * `travel` the pointer movement in px since then and `center` the control's
 * centre on screen when it began.
 */
export function dragOffset(start: { dx: number; dy: number }, travel: Point, center: Point, viewport: Size): { dx: number; dy: number } {
  const short = Math.min(viewport.width, viewport.height);
  const margin = short * EDGE_MARGIN;
  const x = clamp(center.x + travel.x, margin, viewport.width - margin);
  const y = clamp(center.y + travel.y, margin, viewport.height - margin);
  return { dx: start.dx + (x - center.x) / short, dy: start.dy + (y - center.y) / short };
}

/** Top-left corner that keeps a box on screen; a box larger than the screen is centred on that axis. */
export function clampBox(origin: Point, size: Size, viewport: Size): Point {
  const fit = (start: number, length: number, limit: number): number =>
    length >= limit ? (limit - length) / 2 : clamp(start, 0, limit - length);
  return { x: fit(origin.x, size.width, viewport.width), y: fit(origin.y, size.height, viewport.height) };
}

/** The rect a control takes once it is scaled by `factor` around its centre. */
export function scaleRect(rect: Rect, factor: number): Rect {
  const width = rect.width * factor;
  const height = rect.height * factor;
  return { left: rect.left - (width - rect.width) / 2, top: rect.top - (height - rect.height) / 2, width, height };
}

/** Stored offset that brings a control drawn at `rect` back on screen (used after it grows). */
export function fitOffset(offset: { dx: number; dy: number }, rect: Rect, viewport: Size): { dx: number; dy: number } {
  const short = Math.min(viewport.width, viewport.height);
  const target = clampBox({ x: rect.left, y: rect.top }, rect, viewport);
  if (target.x === rect.left && target.y === rect.top) return { dx: offset.dx, dy: offset.dy };
  return { dx: offset.dx + (target.x - rect.left) / short, dy: offset.dy + (target.y - rect.top) / short };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;
}

export function stepScale(scale: number, direction: 1 | -1): number {
  const next = Math.round((scale + direction * SCALE_STEP) * 10) / 10;
  return clamp(next, LAYOUT_LIMITS.scale.min, LAYOUT_LIMITS.scale.max);
}

/** The toolbar takes the half of the screen the selected control is not in. */
export function toolbarPlacement(selected: Rect | null, viewport: Size): "top" | "bottom" {
  if (!selected) return "top";
  return selected.top + selected.height / 2 < viewport.height / 2 ? "bottom" : "top";
}
