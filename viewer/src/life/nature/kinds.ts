// What a surface is, from its colour alone, as the shaders tell it (map fills and tree parts share one material each), and the
// season curves. Each rule is here twice, TS and GLSL, so the tests check the GLSL's thresholds.
import { MAP_KINDS } from "../../map/ground/osmGround.ts";
import { PAVING, SURFACES } from "../../map/ground/outdoor.ts";
import { BLUE, isWater, PALE } from "../../map/ground/fills/water.ts";
import { TONES } from "../../map/ground/paint/paint.ts";

type RGB = readonly [number, number, number];

export const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const SOFT = 0.015, NEAR = 0.01;
const linear = (h: number) => [h >> 16, (h >> 8) & 255, h & 255].map((v) => toLinear(v / 255));
/** Plain plaza fills, linear as Batch.fill stores them: the OSM plaza and its paving (outdoor.ts PAVING, SURFACES). */
const PLAZA = [MAP_KINDS.plaza.color, ...Object.values(PAVING), ...Object.values(SURFACES.plaza!)].map(linear);
/** Paint on roads, paths and car parks. */
const PAINT = Object.values(TONES).map(linear);
/** Painted ground that is greener than it is red or blue, as grass is, and yet hard. */
const GREEN = [TONES.green, SURFACES.pitch!.acrylic].map(linear);
/** The blue of pickleball courts: a coat on asphalt that keeps its colour. */
const COURT = [TONES.court].map(linear);
/** Artificial turf: snow lies on it, and nothing grows there. */
const TURF = [SURFACES.pitch!.artificial_turf].map(linear);
/** Paint the tyres wear off the road (ground/asphalt.ts): by name, so a tone added for something else, such as a kerb, stays whole. */
const WORN = [TONES.white, TONES.yellow, TONES.blue, TONES.red].map(linear);
/** Small paving stones; with them and the plazas, what is laid in slabs (ground/paving.ts): concrete paths and platforms. */
const STONES = [SURFACES.path!.paving_stones, SURFACES.plaza!.paving_stones, SURFACES.road!.paving_stones].map(linear);
const SLABS = [...PLAZA, ...STONES, ...[MAP_KINDS.path.color, MAP_KINDS.platform.color, MAP_KINDS.island.color, SURFACES.road!.concrete].map(linear)];
/** Black top: roads and lots (the kinds' own colours) and the paths and courts tagged so. */
const TAR = [MAP_KINDS.road.color, MAP_KINDS.parking.color, SURFACES.path!.asphalt, SURFACES.pitch!.asphalt].map(linear);
/** Loose stone and packed earth, the bed of the rails with them. */
const LOOSE = [MAP_KINDS.bed.color, MAP_KINDS.rail.color, SURFACES.path!.gravel, SURFACES.path!.dirt, SURFACES.road!.gravel, SURFACES.road!.packed, SURFACES.island!.gravel, SURFACES.road!.dirt, SURFACES.pitch!.sand].map(linear);
/** Planting beds: as snowy as the lawn round them. */
const BEDS = [MAP_KINDS.bed.color].map(linear);
const among = (fills: number[][], [r, g, b]: RGB) => fills.some((p) => Math.hypot(r - p[0], g - p[1], b - p[2]) < NEAR);
export const isPaint = (c: RGB) => among(PAINT, c);
export const isTurf = (c: RGB) => among(TURF, c);
export const isSlab = (c: RGB) => among(SLABS, c);
export const isTar = (c: RGB) => among(TAR, c);
export const isLoose = (c: RGB) => among(LOOSE, c);
/** A map fill's colour (map/osmGround.ts MAP_KINDS: vertex colour bytes / 255, as the shader sees them): water (pale, blue over red: a deeper blue is the paint of
 *  an accessible parking space),
 *  soft ground where snow lies (green over red and blue, but for green paint: grass, woods, pitches, the land), plaza (cleared in part in winter),
 *  else paved (plowed). */
export function groundKind([r, g, b]: RGB) {
  if (isWater(r, g, b)) return "water";
  if (g - Math.max(r, b) > SOFT && !among(GREEN, [r, g, b])) return "soft";
  return among(PLAZA, [r, g, b]) ? "plaza" : "paved";
}
const amongGlsl = (name: string, fills: number[][]) => `float ${name}(vec3 c) {
  float p = 0.0;
  ${fills.map((q) => `p = max(p, step(distance(c, vec3(${q.map((v) => v.toFixed(4)).join(", ")})), ${NEAR}));`).join("\n  ")}
  return p;
}`;
export const GROUND_GLSL = `
float lifeIsWater(vec3 c) { return step(${BLUE}, c.b - c.r) * step(c.g, c.b) * step(${PALE}, c.g); }
${amongGlsl("lifeIsGreenPaint", GREEN)}
float lifeIsSoft(vec3 c) { return (1.0 - lifeIsWater(c)) * step(${SOFT}, c.g - max(c.r, c.b)) * (1.0 - lifeIsGreenPaint(c)); }
${amongGlsl("lifeIsTurf", TURF)}
${amongGlsl("lifeIsPlaza", PLAZA)}
${amongGlsl("lifeIsBed", BEDS)}
${amongGlsl("lifeIsPaint", PAINT)}
${amongGlsl("lifeIsSlab", SLABS)}`;
/** Only the lit ground tells these apart (grass.ts). */
export const PAVED_GLSL = `
${amongGlsl("lifeIsWorn", WORN)}
${amongGlsl("lifeIsCourt", COURT)}
${amongGlsl("lifeIsStones", STONES)}
${amongGlsl("lifeIsTar", TAR)}
${amongGlsl("lifeIsLoose", LOOSE)}`;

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
/** A green leaf as bright as leaves in a crown are. The models' tints run from 0.07 to 0.27, but nearly every kind measured reflects 0.06 to 0.13 of the
 *  light, a blue spruce 0.10 with less blue than green (USGS spectral library splib05a), and in a crown they shade one another: each is drawn most
 *  of the way to the lower half of that, and none yellower than a healthy leaf, or a purer green than any is. */
export const LEAF_GLSL = `
vec3 lifeTrueLeaf(vec3 c, float needle) {
  if (c.r >= c.g) return c; // purple leaves, fruit
  c *= pow(mix(0.085, 0.07, needle) / dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.8);
  return vec3(clamp(c.r, 0.55 * c.g, 0.72 * c.g), c.g, clamp(c.b, 0.33 * c.g, 0.9 * c.g));
}`;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Broadleaf crowns through the fall, from clock.ts bare(): gold, how far the leaves have turned; drop, the share fallen. */
export const autumn = (bare: number) => ({ gold: smooth(0, 0.5, bare), drop: smooth(0.35, 1, bare) });
/** How frozen open water is, from clock.ts winter(): only in deep winter. */
export const frozen = (winter: number) => smooth(0.6, 1, winter);
