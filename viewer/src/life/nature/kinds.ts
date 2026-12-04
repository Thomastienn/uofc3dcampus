// What a surface is, from its colour alone, as the shaders tell it (map fills and tree parts share one material each), and the
// season curves. Each rule is here twice, TS and GLSL, so the tests check the GLSL's thresholds. No three.js.

type RGB = readonly [number, number, number];

const WATER = 0.15, SOFT = 0.015;
/** A map fill's colour (map/osmGround.ts MAP_KINDS: vertex colour bytes / 255, as the shader sees them): water (blue over red),
 *  soft ground where snow lies (green over red and blue: grass, woods, pitches, the land), else paved (plowed in winter). */
export function groundKind([r, g, b]: RGB) {
  if (b - r > WATER && b >= g) return "water";
  return g - Math.max(r, b) > SOFT ? "soft" : "paved";
}
export const GROUND_GLSL = `
float lifeIsWater(vec3 c) { return step(${WATER}, c.b - c.r) * step(c.g, c.b); }
float lifeIsSoft(vec3 c) { return (1.0 - lifeIsWater(c)) * step(${SOFT}, c.g - max(c.r, c.b)); }`;

const LEAF = 1.08, NEEDLE = 0.47;
/** A tree part's diffuse colour (trim texel x vertex tint, linear): foliage is greener than red or bluer than green (blue spruce,
 *  purple chokecherry); bark, fruit and berries are warm greys (red >= green >= blue). */
export const isLeaf = ([r, g, b]: RGB) => g > r * LEAF || b > g * LEAF;
/** Conifer foliage is bluer than broadleaf (blue over green >= NEEDLE; broadleaf greens <= 0.45, spruce and pines >= 0.48).
 *  Only for materials drawing every kind; trees.ts knows the group per model otherwise. Larch reads broadleaf, which it is in autumn. */
export const isNeedle = ([r, g, b]: RGB) => g > r && b > g * NEEDLE;
export const TREE_GLSL = `
float lifeIsLeaf(vec3 c) { return max(step(c.r * ${LEAF}, c.g), step(c.g * ${LEAF}, c.b)); }
float lifeIsNeedle(vec3 c) { return step(c.r, c.g) * step(c.g * ${NEEDLE}, c.b); }`;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Broadleaf crowns through the fall, from clock.ts bare(): gold, how far the leaves have turned; drop, the share fallen. */
export const autumn = (bare: number) => ({ gold: smooth(0, 0.5, bare), drop: smooth(0.35, 1, bare) });
/** How frozen open water is, from clock.ts winter(): only in deep winter. */
export const frozen = (winter: number) => smooth(0.6, 1, winter);
