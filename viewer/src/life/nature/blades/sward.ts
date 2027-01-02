// One blade of the lawn, in the shader: where it stands, how high, which way it bends and its colour, all from its cell and number
// (tiles.ts) and the lawn map (lawnMap.ts). It takes the colour of the shader lawn under it (ground/turf.ts), so the two never part.
import { RELIEF_GLSL } from "../ground/close";
import { TURF_GLSL } from "../ground/turf";
import { SAT_GLSL } from "../../../map/ground/satelliteGlsl";
import { HALF } from "./lawnMap";
import { FLOWER, LAYERS, MIDDLE } from "./tiles";

/** m from the eye the lawn has all its blades; past it they thin out as fast as they shrink on screen, so they cover the same share of it. */
const FULL = 4.6;
const REACH = LAYERS[0].reach.toFixed(1), NEAR = LAYERS[1].reach.toFixed(1);

export const BLADE_PARS = `
attribute vec4 blade; // number, rank, side, height up it
attribute vec3 cell; // column, row, m a side
uniform sampler2D bl_map, lifeNoise;
uniform vec3 bl_box; // the map's middle x, z and base height
uniform float bl_high, bl_low, bl_t, bl_px; // m of the eye over the ground; 1 near the ground to 0 high up; wind time, s; radians a pixel
uniform float bl_green, bl_snow, bl_yellow, bl_clover; // the season's green, snow, dandelions and clover, 0..1
varying vec3 vBlade; // its colour
varying vec3 vBladeUp; // its normal, in the world
varying float vThin; // how much light it lets through
vec4 lifeN(vec2 uv) { return textureLod(lifeNoise, uv, 0.0); }
${SAT_GLSL}${RELIEF_GLSL}${TURF_GLSL}
// three even random numbers from whole ones (Jarzynski and Olano, "Hash functions for GPU rendering", pcg3d): the same on every chip
vec3 blRandom(ivec3 at) {
  uvec3 v = uvec3(at) * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec3(v >> 8u) / 16777216.0;
}
vec4 blMap(vec2 uv, float level) { return textureLod(bl_map, uv, level); }`;

export const BLADE_VERT = `
vec3 transformed = vec3(0.0, -1e4, 0.0); // a blade that does not show: all its corners in one place
vBlade = vec3(0.0); vBladeUp = vec3(0.0, 1.0, 0.0); vThin = 0.0;
{
  int id = int(blade.x), size = int(cell.z);
  bool flower = id >= ${FLOWER};
  vec3 h1 = blRandom(ivec3(ivec2(cell.xy), id)), h2 = blRandom(ivec3(ivec2(cell.xy), id + 8192));
  vec2 p = (cell.xy + h1.xy) * cell.z, away = p - cameraPosition.xz;
  float d = length(vec3(away, bl_high)), rank = blade.y, t = min(blade.w, 1.0);
  float keep = min(0.72, ${FULL.toFixed(1)} * ${FULL.toFixed(1)} / (d * d)) * (1.0 - smoothstep(0.6 * ${REACH}, ${REACH}, d)) * bl_low;
  float near = 1.0 - smoothstep(0.65 * ${NEAR}, ${NEAR}, d); // the near draw's end, seen by none
  if (flower) keep = near;
  if (keep * 2.5 > rank) {
    vec2 uv = (p - bl_box.xy) / ${(2 * HALF).toFixed(1)} + 0.5;
    uv.y = 1.0 - uv.y;
    vec4 at = blMap(uv, 0.0), round = blMap(uv, 2.6);
    // under a roof but for its edge, which often stands out over the grass
    bool lawn = at.r > 0.5 && blMap(uv, 3.6).a < 0.8;
    float bare = 1.0 - round.r;
    vec2 past = vec2(0.0); // the way to the paving
    if (lawn && bare > (rank < ${LAYERS[0].to} ? 0.2 : 0.04)) {
      past = vec2(round.r - blMap(uv + vec2(0.003, 0.0), 2.6).r, blMap(uv + vec2(0.0, 0.003), 2.6).r - round.r);
      past /= max(length(past), 1e-4);
    }
    if (lawn && bare > 0.04 && rank >= ${LAYERS[0].to}) {
      // crowd toward the paving, so that the lawn ends in grass and not in a cut
      vec2 q = p + past * 0.34 * h2.y, to = (q - bl_box.xy) / ${(2 * HALF).toFixed(1)} + 0.5;
      vec4 there = blMap(vec2(to.x, 1.0 - to.y), 0.0);
      if (there.r > 0.5) p = q, at = there;
    }
    float foot = smoothstep(0.02, 0.25, round.a);
    float edge = max(smoothstep(0.03, 0.45, bare), foot) * (1.0 - 0.75 * smoothstep(9.0, 24.0, d)); // from afar they were a line of specks
    keep *= 1.0 + 1.5 * edge; // some are kept for the edges
    float grown = flower ? 1.0 : smoothstep(0.0, 0.45, 1.0 - rank / max(keep, 1e-4)) * (rank < ${LAYERS[0].to} ? 1.0 : near);
    float lush = lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 9.0).g, wild = lifeN(mat2(0.6, -0.8, 0.8, 0.6) * p / 31.0).g;
    // mown, but for what the mower does not reach
    float high = mix(mix(0.055, 0.105, h2.x) * mix(0.75, 1.25, smoothstep(0.35, 0.65, lush)), mix(0.08, 0.22, h2.x * h2.x), edge) - 0.12 * bl_snow;
    float width = 0.0028 + 0.0024 * h2.y;
    if (!flower) {
      // clover and other broad leaves in some stretches, low between the blades
      float patches = smoothstep(0.56, 0.68, lifeN(mat2(0.28, 0.96, -0.96, 0.28) * p / 3.1).r);
      float weed = step(h2.z, 0.6 * patches * smoothstep(0.42, 0.6, wild)) * step(0.3, h2.y);
      width *= 1.0 + 1.5 * weed;
      high *= 1.0 - 0.35 * weed;
      vThin = weed;
    }
    bool yellow = h2.z < bl_yellow * smoothstep(0.45, 0.62, wild), white = !yellow && h2.z > 1.0 - bl_clover * smoothstep(0.5, 0.62, wild);
    if (lawn && grown * bl_low > 0.0 && high > 0.01 && (!flower || yellow || white)) {
      float weed = vThin;
      high *= grown * mix(0.6, 1.0, bl_low);
      // the paving lies up to 20 cm over the lawns: along it the turf rises to meet it
      float rise = clamp((round.g - at.g) / max(bare, 0.05), 0.0, 0.22) * smoothstep(0.0, 0.5, bare);
      vec3 root = vec3(p.x, bl_box.z + at.g + rise - 0.01, p.y);
      float turn = 6.2832 * h2.y + 11.0 * h1.z;
      vec2 lean = normalize(vec2(cos(turn), sin(turn)) + 0.9 * smoothstep(0.2, 0.5, bare) * past + 1e-4), side = vec2(-lean.y, lean.x), look = away / max(length(away), 1e-3);
      // far blades face the eye and are never under a pixel wide, or they would sparkle
      vec2 across = vec2(-look.y, look.x);
      side = normalize(mix(side, across * (dot(side, across) < 0.0 ? -1.0 : 1.0), smoothstep(3.0, 9.0, d)) + 1e-4);
      width = max(width, 0.62 * bl_px * d) * mix(1.0, 1.25, edge);
      // the trees' wind (trees.ts), with a flutter of its own
      float gust = 0.55 + 0.45 * sin(bl_t * 0.23 + p.x * 0.003) * sin(bl_t * 0.37 - p.y * 0.004);
      vec2 wind = vec2(0.92, 0.39) * gust * (0.18 + 0.2 * sin(bl_t * 2.1 - 0.9 * dot(p, vec2(0.92, 0.39)) + 1.5 * h1.z));
      float bend = mix(0.25, 1.0, h1.z) * mix(0.75, 1.0, edge);
      vec2 off = (lean * bend + wind) * high * t * t;
      if (flower) {
        off = (lean * 0.25 + wind) * high * t;
        high *= yellow ? 1.0 : 1.25;
      }
      transformed = root + vec3(off.x, high * t * (1.0 - 0.18 * bend * t), off.y) + vec3(side.x, 0.0, side.y) * blade.z * width * (flower ? 0.4 : 1.0);

      vec3 soft = cfSatSoft(p, vec3(0.1, 0.13, 0.06));
      float light = dot(soft, vec3(0.2126, 0.7152, 0.0722));
      vec3 c = lifeSward(p, bl_green) * at.b * mix(1.0, clamp(light / 0.12, 0.7, 1.3), 0.6 * (1.0 - lifeNoLawn(soft))); // as grass.ts near the eye
      // young leaves yellower, old ones bluer, and a dry one here and there
      c *= mix(0.72, 1.32, h1.z) * mix(vec3(0.78, 0.95, 0.85), vec3(1.22, 1.06, 1.1), h2.x);
      c = mix(c, vec3(0.26, 0.235, 0.1) * at.b, step(0.94, h2.y) * 0.6);
      c = mix(c, c * vec3(0.66, 0.92, 0.8), weed);
      c *= mix(mix(0.3, 0.85, smoothstep(5.0, 18.0, d)), 1.5, t); // in the others' shade at the root; from afar, where few stand, it made dark specks
      vThin = t * (1.0 - 0.6 * weed);
      if (blade.w > 1.5) {
        // a head: a disc tilted a little its own way
        float a = 6.2832 * blade.z, middle = step(${(MIDDLE - 0.5).toFixed(1)}, blade.z), r = max(yellow ? 0.016 : 0.009, 0.9 * bl_px * d) * (1.0 - middle);
        transformed = root + vec3(off.x + r * cos(a), high + (middle > 0.5 ? 0.006 : 0.0) + 0.5 * r * cos(a - turn), off.y + r * sin(a));
        c = yellow ? mix(vec3(0.85, 0.52, 0.01), vec3(0.7, 0.36, 0.0), middle) : mix(vec3(0.62, 0.6, 0.52), vec3(0.5, 0.4, 0.34), middle);
        vThin = 0.3;
      }
      vBlade = cfSatLit(c);
      vBladeUp = normalize(vec3(side.x * blade.z * 0.35 - lean.x * 0.2, 1.0, side.y * blade.z * 0.35 - lean.y * 0.2)); // near the lawn's own, or it sparkles
    }
  }
}`;

/** Grass stands: the sun strikes its blades from the side too, so that a low one lights a lawn more than a floor. Per colour of the lawn. */
export const STANDING = "0.34 * sqrt(max(1.0 - pow(inverseTransformDirection(directLight.direction, viewMatrix).y, 2.0), 0.0)) * vec3(0.74, 1.1, 0.65)";

/** The sun on a blade's side, and through one seen against it. */
export const BLADE_LIGHT = `
#if NUM_DIR_LIGHTS > 0
{
  reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * RECIPROCAL_PI * ${STANDING};
  float into = pow(max(dot(-geometryViewDir, directLight.direction), 0.0), 3.0);
  reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(1.15, 1.2, 0.5) * RECIPROCAL_PI * vThin * (0.12 + 1.1 * into);
}
#endif`;

/** No blade over a fallen leaf (litter.ts draws it on the ground): it lies on them. */
export const BLADE_LEAVES = `
#ifdef BLADE_FALL
if (lifeLitter > 0.0) {
  float heap, cover = lifeLitterAt(vLifeW.xz, heap);
  if (lifeLeaves(vLifeW.xz, cover, 0.0).a > 0.4) discard;
}
#endif`;
