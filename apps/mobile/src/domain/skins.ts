export const SKINS = [
  { id: "pro", name: "Pro", description: "Matte dotted black body, blue neon edge, colored face letters" },
  { id: "neon", name: "Neon", description: "Carbon body, glossy black buttons, blue glow" },
  { id: "retro8", name: "Retro 8-bit", description: "Classic two-button pad: grey shell, dark panel, cross d-pad, red B and A" },
  { id: "retro16", name: "Retro 16-bit", description: "Rounded grey body, four colored face buttons" },
  { id: "green", name: "Green", description: "Dark green body, translucent buttons, colored letters" },
  { id: "geo", name: "Geometric", description: "Matte black with geometric face glyphs" },
  { id: "shapes", name: "Shapes", description: "White two-tone body, touch panel, colored shape buttons" },
  { id: "midnight", name: "Midnight", description: "Matte midnight black, blue-lit touch panel, grey shape buttons" },
  { id: "aurora", name: "Aurora", description: "White grips, dark body, blue light line, shape glyphs" },
] as const;

export type SkinId = (typeof SKINS)[number]["id"];

/** Skins whose face buttons show shape glyphs instead of letters. */
const GLYPH_SKINS: ReadonlySet<SkinId> = new Set<SkinId>(["geo", "shapes", "midnight", "aurora"]);

export function usesFaceGlyphs(skin: SkinId): boolean {
  return GLYPH_SKINS.has(skin);
}

export function isSkinId(value: unknown): value is SkinId {
  return SKINS.some((skin) => skin.id === value);
}
