// What a surface is, from its colour alone, as the shaders tell it (map fills and tree parts share one material each), and the
// season curves. Each rule is here twice, TS and GLSL, so the tests check the GLSL's thresholds.
import { MAP_KINDS } from "../../map/ground/osmGround.ts";
import { PAVING, SURFACES } from "../../map/ground/outdoor.ts";
import { TONES } from "../../map/ground/paint/paint.ts";

type RGB = readonly [number, number, number];

export const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const WATER = 0.15, PALE = 0.45, SOFT = 0.015, NEAR = 0.01;
const linear = (h: number) => [h >> 16, (h >> 8) & 255, h & 255].map((v) => toLinear(v / 255));
/** Plain plaza fills, linear as Batch.fill stores them: the OSM plaza and its paving (outdoor.ts PAVING, SURFACES). */
const PLAZA = [MAP_KINDS.plaza.color, ...Object.values(PAVING), ...Object.values(SURFACES.plaza!)].map(linear);
/** Paint on roads, paths and car parks. */
const PAINT = Object.values(TONES).map(linear);
const among = (fills: number[][], [r, g, b]: RGB) => fills.some((p) => Math.hypot(r - p[0], g - p[1], b - p[2]) < NEAR);
export const isPaint = (c: RGB) => among(PAINT, c);
/** A map fill's colour (map/osmGround.ts MAP_KINDS: vertex colour bytes / 255, as the shader sees them): water (pale, blue over red: a deeper blue is the paint of
 *  an accessible parking space),
 *  soft ground where snow lies (green over red and blue: grass, woods, pitches, the land), plaza (cleared in part in winter),
 *  else paved (plowed). */
export function groundKind([r, g, b]: RGB) {
  if (b - r > WATER && b >= g && g > PALE) return "water";
  if (g - Math.max(r, b) > SOFT) return "soft";
  return among(PLAZA, [r, g, b]) ? "plaza" : "paved";
}
const amongGlsl = (name: string, fills: number[][]) => `float ${name}(vec3 c) {
  float p = 0.0;
  ${fills.map((q) => `p = max(p, step(distance(c, vec3(${q.map((v) => v.toFixed(4)).join(", ")})), ${NEAR}));`).join("\n  ")}
  return p;
}`;
export const GROUND_GLSL = `
float lifeIsWater(vec3 c) { return step(${WATER}, c.b - c.r) * step(c.g, c.b) * step(${PALE}, c.g); }
float lifeIsSoft(vec3 c) { return (1.0 - lifeIsWater(c)) * step(${SOFT}, c.g - max(c.r, c.b)); }
${amongGlsl("lifeIsPlaza", PLAZA)}
${amongGlsl("lifeIsPaint", PAINT)}`;

const LEAF = 1.08, FRUIT = 4;
/** A tree part's diffuse colour (trim texel x vertex tint, linear): foliage is greener than red or bluer than green (blue spruce,
 *  purple chokecherry); bark, fruit and berries are warm greys (red >= green >= blue). */
export const isLeaf = ([r, g, b]: RGB) => g > r * LEAF || b > g * LEAF;
/** Fruit and berries (crabapple, mountain ash): not foliage, and redder than any bark (red over green 2.8 at most, a Scots pine; berries 5.7 up); they fall with the leaves. */
export const isFruit = (c: RGB) => !isLeaf(c) && c[0] > c[1] * FRUIT;
/** The linear texel of the trim's cream swatch, which every tree part but the palest bark is tinted over. */
const CREAM: RGB = [222, 212, 192].map((v) => toLinear(v / 255)) as [number, number, number];
/** A tree model's vertex tint as the part's drawn colour, for isLeaf and isFruit: grey bark over the warm swatch has a bluish tint. */
export const overTrim = ([r, g, b]: RGB): RGB => [r * CREAM[0], g * CREAM[1], b * CREAM[2]];
export const TREE_GLSL = `
float lifeIsLeaf(vec3 c) { return max(step(c.r * ${LEAF}, c.g), step(c.g * ${LEAF}, c.b)); }
float lifeIsFruit(vec3 c) { return (1.0 - lifeIsLeaf(c)) * step(c.g * ${FRUIT.toFixed(1)}, c.r); }`;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Broadleaf crowns through the fall, from clock.ts bare(): gold, how far the leaves have turned; drop, the share fallen. */
export const autumn = (bare: number) => ({ gold: smooth(0, 0.5, bare), drop: smooth(0.35, 1, bare) });
/** How frozen open water is, from clock.ts winter(): only in deep winter. */
export const frozen = (winter: number) => smooth(0.6, 1, winter);
