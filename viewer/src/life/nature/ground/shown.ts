// The land no map names, on High: what the aerial shows there, a lane, a driveway, a yard of packed earth or a tower's forecourt, is
// ground of that kind near the eye too. Without this all of it was lawn, and off campus every drive and back lane was grass.
import { MAP_KINDS } from "../../../map/ground/osmGround.ts";
import { SURFACES } from "../../../map/ground/outdoor.ts";
import { toLinear } from "../kinds.ts";

/** Linear, in the aerial: lawns have r/g to 0.95 and b/g to 0.5, lanes and bare earth 1.05 and 0.6 to 0.75, asphalt and concrete 0.95 and
 *  0.75 up. */
const EARTH = { red: 1.01, blue: 0.53, light: 0.2 }, PAVED = { red: 0.8, blue: 0.7, light: 0.1 }, PALE = 0.44;
const lin = (h: number) => `vec3(${[h >> 16, (h >> 8) & 255, h & 255].map((v) => toLinear(v / 255).toFixed(4)).join(", ")})`;

/** What a linear colour of the aerial is: shownGround() in the shader. */
export function shownAs([r, g, b]: readonly [number, number, number]): "lawn" | "earth" | "concrete" | "asphalt" {
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (r > EARTH.red * g && b > EARTH.blue * g && light > EARTH.light) return light > PALE ? "concrete" : "earth";
  if (r > PAVED.red * g && b > PAVED.blue * g && light > PAVED.light) return light > PALE ? "concrete" : "asphalt";
  return "lawn";
}

/** lifeShown(p, land): the map fill of what the aerial shows at world xz p, land where that is a lawn. Needs SAT_GLSL and lifeN. */
export const SHOWN_GLSL = `
bool lifeTan(vec3 c) { return c.r > ${EARTH.red} * c.g && c.b > ${EARTH.blue} * c.g && dot(c, vec3(0.2126, 0.7152, 0.0722)) > ${EARTH.light}; }
bool lifeGrey(vec3 c) { return c.r > ${PAVED.red} * c.g && c.b > ${PAVED.blue} * c.g && dot(c, vec3(0.2126, 0.7152, 0.0722)) > ${PAVED.light}; }
vec3 lifeShown(vec2 p, vec3 land) {
  vec2 uv = (p - cfSatBounds.xy) / cfSatBounds.zw;
  if (cfSatEdge(uv) < 1.0) return land; // the far aerial is too coarse to tell
  // its edges break up as a verge does, and hide the photo's pixels
  vec3 raw = cfSatSample(p, uv) * (1.0 + 0.1 * (lifeN(p / 1.3).r - 0.5) * vec3(1.0, -1.0, 1.0));
  if (!lifeTan(raw) && !lifeGrey(raw)) return land;
  // which paving, over some 3 m: pixel by pixel one lay in the other like puddles, and the rim of a drive, half lawn in the photo, was asphalt
  vec3 broad = textureLod(cfSatMap, uv, 2.0).rgb;
  vec2 rim = 1.5 / cfSatBounds.zw;
  float pale = 0.0;
  for (int i = 0; i < 4; i++) pale = max(pale, dot(textureLod(cfSatMap, uv + rim * (i < 2 ? vec2(float(i) * 2.0 - 1.0, 0.0) : vec2(0.0, float(i) * 2.0 - 5.0)), 1.0).rgb, vec3(0.2126, 0.7152, 0.0722)));
  return pale > ${PALE} ? ${lin(MAP_KINDS.plaza.color)} : lifeTan(broad) ? ${lin(SURFACES.road!.gravel)} : ${lin(MAP_KINDS.road.color)};
}`;
