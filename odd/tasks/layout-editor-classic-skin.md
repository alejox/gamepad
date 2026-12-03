# Layout editor + Classic (retro 8-bit) skin

## Objective

1. An in-app layout editor: the user moves, resizes and hides gamepad
   controls, per skin, and the result persists.
2. Rebuild the `retro8` skin to match the user's reference image (classic
   two-button 8-bit controller).

## Problem / Why

Every skin renders every control in fixed positions. The reference design has
no sticks, shoulders or X/Y, so a skin must be able to hide controls and
rearrange the rest. Users also want to tune button placement for their hands.
A previous attempt (V8 "Custom photo", commit e8935f5, reverted by 781f3ac)
tied the editor to a user photo and was removed; this one edits the real
skins instead.

## Scope

In:
- Domain `layout`: per-skin overrides per control
  `{ dx, dy, scale, hidden }`, validated, clamped, versioned, persisted in
  settings as `layouts: Partial<Record<SkinId, SkinLayout>>`.
- Skin default layouts as data (e.g. `retro8` hides sticks, L3/R3, shoulders,
  X, Y by default). User overrides merge over skin defaults.
- Overrides applied as CSS transform (translate + scale) on the existing
  elements, so skin CSS selectors and DOM structure stay intact. Hidden
  controls keep their layout box (no reflow of siblings) and receive no input.
- Editor mode on the pad (entered from Settings → "Edit layout"): live input
  disabled; tap selects a control; drag moves it; size −/+ ; hide/show toggle
  (hidden controls shown ghosted while editing); "Reset skin layout"; Done.
- Settings and Disconnect tools can be moved but never hidden (no lock-out).
- `retro8` skin rebuilt with scoped CSS: light grey shell, dark inner panel,
  black cross D-pad with arrow glyphs and round hub, grey stripes in the
  centre, red SELECT/START lettering above two dark pill buttons in a light
  well, red round B and A in light square wells with red letters below.
  CSS/inline SVG only; no bitmap of the reference, no trademarks.

Out:
- User-uploaded images (the reverted V8 feature).
- Changing which protocol button a control sends (key mapping already exists).
- Portrait layouts.

## Constraints

- Artifacts in English. Conventional Commits, no AI attribution lines.
- Branch `feat/layout-editor-classic-skin`; no push.
- Existing skins must look unchanged when the user has no overrides.
- Old persisted settings (no `layouts`) must load without loss.
- Gamepad input composables capture pointers; the editor must not fight them.

## Tasks

- [x] L1 Layout domain (types, defaults per skin, parse/clamp/merge) +
      settings persistence, test-first.
- [x] L2 Apply layout on GamepadView (transform/hidden, no input when hidden).
- [x] L3 Editor mode (select, drag, size, hide/show, reset, done) + entry
      point in Settings.
- [x] L4 `retro8` rebuilt to the reference + its default layout + settings
      preview.
- [x] L5 Docs: README section, skin template note.
- [x] L6 Ninth skin `aurora` from a second reference (asymmetric default
      arrangement) + editor fixes: grown controls stay on screen, movable
      toolbar.

Route: delegated writer (multi-file, non-trivial). Forecast ~900–1200 authored
lines; delivery strategy ask-on-risk, decided when a PR is requested.

## Acceptance criteria

- `npm test`, `npm run typecheck`, `npm run build` pass.
- With no overrides, pro/neon/shapes/midnight render as before.
- retro8 matches the reference structure in a 20:9 landscape viewport.
- Moving/hiding a control survives an app reload; reset restores defaults.
- Hidden control sends nothing; moved stick/d-pad still track correctly.

## Progress / Evidence

Route for every task: delegated writer (multi-file, non-trivial).

- L1 `89bee29` — `domain/layout.ts`, `domain/skins.ts` (skins moved out of
  `settings.ts`, re-exported), `Settings.layoutVersion` / `layouts`.
  RED: `npm test -w @gamepad/mobile` → 2 files failed, "Cannot find module
  '../src/domain/layout.js'". GREEN: 8 files, 92 tests passed.
  `settings.test.ts` "restores valid fields" now compares against defaults
  plus the stored fields (settings gained two fields).
- L2 `d02c2ba` — `layoutStyle` (RED: "layoutStyle is not a function", 2
  failed; GREEN: 94 passed) and `GamepadView` spreading `control(id)` on each
  existing element; `.layout-hidden` keeps the box. Overrides use the CSS
  `translate` / `scale` properties, which compose with skin `transform`s.
- L3 `e9f651d`, `5417909` — `domain/layoutEditor.ts` helpers (RED: module
  missing; GREEN: 10 tests), `composables/useLayoutEditor.ts`,
  `components/LayoutEditor.vue` (container) and `LayoutToolbar.vue`
  (presentational), `editing` prop on the pad, "Edit layout" in Settings.
  Settings was only reachable from the paired pad, so the connect screen got
  a Settings button (smallest route to the editor without a connection).
  UI has no runnable RED; checked in a browser at 800x360: select, drag,
  resize, hide/show, reset control, reset skin with confirm, toolbar flip,
  persisted JSON in storage.
- L4 `94f94c0` — `retro8` rebuilt with scoped rules in `skins.css`, new
  Settings preview and description. No runnable RED (CSS); compared against
  the reference in a browser at 800x360, and `pro` checked unchanged.
- L5 `d3bda3d` — README "Skins and layout editor", note in the skin template.

- L6 `6d2d57b` (skin), `54c75e4` (editor fixes). Route: delegated writer.
  - Skin: `aurora` in `SKINS` after `midnight` and in the glyph skins; scoped
    rules in `skins.css`. The arrangement is CSS placement (each control
    absolute against the nearest screen edge, in vmin), not
    `SKIN_DEFAULT_LAYOUTS`, so "Reset all" returns to it and overrides apply
    on top. Grips are one inline SVG per side (mirrored); gradient layers
    close the notch between them, so the art holds from 16:9 to 20:9+.
    L3 / R3 kept visible as small pills (L3 above the left stick, R3 under
    the right one). Settings preview uses the skin's variables only.
  - Editor: `clampBox`, `scaleRect`, `fitOffset`, `rectsOverlap` in
    `domain/layoutEditor.ts`. `+` now re-fits the offset so the whole grown
    control stays on screen (scaling keeps the centre, so a centre-only clamp
    would have been a no-op). The toolbar has a drag handle; a parked toolbar
    re-docks when the newly selected control lies under it.
  - RED: `npm test -w @gamepad/mobile` → 3 files failed, 13 tests failed
    (skin list / glyph skins / aurora restore / aurora layouts dropped,
    `clampBox is not a function` etc.). GREEN: 9 files, 115 tests passed.
    CSS and the toolbar drag have no runnable RED.
  - Browser (vite, 844x390 and 693x390): compared with the reference; pressed
    states forced with the `.pressed` class; L2 grown to 130 % stayed at the
    corner (stored `dx` adjusted); toolbar dragged, re-docked on overlap;
    "Reset all" emptied the stored layout; `retro8` and `pro` unchanged.
  - Checks (repo root): `npm run typecheck` exit 0; `npm test` passed (shared
    58, mobile 115, server 267); `npm run build` built.
  - Not verified: real device / WebView, live input with a paired server,
    screens narrower than 16:9 (the D-pad and right stick wells would touch),
    side safe-area insets (the art is full-bleed).

Final checks (repo root): `npm run typecheck` exit 0; `npm test` all passed
(shared 58, mobile 104, server 267 tests);
`npm run build` built.

Authored lines (`git diff --shortstat 429e1c8 HEAD`, before this doc): 19 files,
1385 insertions, 79 deletions.

Not verified here: a real Android WebView (individual `translate` / `scale`
properties need Chromium 104+), touch dragging on a device, live input with a
paired server after moving a stick or the D-pad.

## Next step

Parent review in a browser/device; then decide delivery (PR slicing) since the
branch is over the ~400-line budget.

## Parent check (2026-12-03)

- `npm test -w @gamepad/mobile` re-run after L5 (104 passed) and L6.
- Browser at 844x390, editor opened from the connect screen: Aurora matches
  the reference arrangement; dragging the cross button persisted
  `layouts.aurora.a = {dx:-0.1282, dy:0.2462}`; retro8 matches the reference
  and shows its hidden controls ghosted in edit mode.
- Debug APK built (`dist-apk/gamepad-debug.apk`, 4.2 MB). No phone attached,
  so not installed.
- Still unverified: touch dragging on a device, Android WebView rendering,
  live input with a paired server after moving a stick or the D-pad.
