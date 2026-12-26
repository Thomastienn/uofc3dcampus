// Slabs near the eye on High: joints across each path and along its edges, or on one grid over a square (frames.ts), each with worn
// edges the low sun catches; every slab a little out of level, its own tone, brushed and stained by itself.
import { MAP_KINDS } from "../../../map/ground/osmGround.ts";
import { SURFACES } from "../../../map/ground/outdoor.ts";
import { toLinear } from "../kinds.ts";
import { AREA, ROAD } from "./frames.ts";
import { TILE } from "./relief.ts";

/** Fills of small stones, a third of a slab. */
const STONES = [...new Set([SURFACES.path!.paving_stones, SURFACES.plaza!.paving_stones, SURFACES.road!.paving_stones])];

/** Every fill a path may have. */
const PATHS = [...new Set([MAP_KINDS.path.color, ...Object.values(SURFACES.path!)])];
/** The other slabs that may cross a square, and how far under a path they are drawn, m. */
const ACROSS = ([[SURFACES.road!.concrete, "road"], [SURFACES.road!.paving_stones, "road"], [MAP_KINDS.island.color, "island"], [MAP_KINDS.platform.color, "platform"]] as const).map(([c, k]): [number, number] => [c, MAP_KINDS.path.y - MAP_KINDS[k].y]);
const rgb = (c: number) => [16, 8, 0].map((s) => toLinear(((c >> s) & 255) / 255).toFixed(4)).join(", ");

export const PAVING_GLSL = `
bool lifeSmall(LifeClaim s) { return ${STONES.map((c) => `s.more.y == ${c}u`).join(" || ")}; }
bool lifeIsPath(vec3 c) { return ${PATHS.map((c) => `distance(c, vec3(${rgb(c)})) < 0.01`).join(" || ")}; }
// whose slabs lie at p, seen along ray, where the fill is c. What is drawn across a square lies some cm above or below it: there p moves on
// to where the ray meets the square, so its slabs run on through, and a path of gravel or asphalt ends at the square. False: no slabs here;
// on a road s is the road's claim. The shader calls lifeClaim here alone: a second call makes all of the ground slower
bool lifeLaid(inout vec2 p, vec3 ray, vec3 fill, bool slab, bool road, out LifeClaim s, out bool small) {
  s.more = uvec4(0u);
  bool any = (slab || road || lifeIsPath(fill)) && lifeClaim(p, road ? ${ROAD}u : 0u, s);
  if (any && !road && (s.more.x & ${AREA}u) != 0u) {
    float down = lifeIsPath(fill) ? 0.0 : ${ACROSS.map(([c, y]) => `distance(fill, vec3(${rgb(c)})) < 0.01 ? ${y.toFixed(3)} : `).join("")}-1.0;
    if (down >= 0.0) {
      vec2 on = ray.xz * clamp((float(s.more.z) * 0.001 - down) / max(-ray.y, 1e-3), -2.0, 2.0);
      p += on, s.uv += vec2(dot(s.a, on), dot(s.b, on));
    }
    slab = true;
  }
  small = any ? lifeSmall(s) : lifeIsStones(fill) > 0.5;
  return slab;
}
// the claim's fill, linear
vec3 lifeFill(LifeClaim s) {
  vec3 c = vec3(uvec3(s.more.y >> 16, s.more.y >> 8, s.more.y) & 255u) / 255.0;
  return pow((c + 0.055) / 1.055, vec3(2.4));
}
// what slabs multiply the tone by at p, t the ground's slope; k 1 near the eye to 0 far off; dx, dy: p's step to the next pixel
float lifeSlabs(LifeClaim s, vec2 p, vec2 dx, vec2 dy, float k, bool stones, inout vec2 t) {
  vec2 uv = s.uv, a = s.a, b = s.b;
  if (stones) uv *= 3.0, a *= 3.0, b *= 3.0;
  vec2 per = vec2(length(a), length(b)), f = fract(uv), side = step(0.5, f) * 2.0 - 1.0; // side: which joint is the nearer
  vec2 off = min(f, 1.0 - f) / per; // m to it
  vec2 px = max(vec2(0.0015), (abs(vec2(dot(dx, a), dot(dx, b))) + abs(vec2(dot(dy, a), dot(dy, b)))) / per); // m a pixel
  const float HALF = 0.008; // m
  // as much of the pixel as the joint fills, so a far one pales instead of breaking up; the third is where the next claim's slabs begin
  vec3 px3 = vec3(px, max(px.x, px.y)), off3 = vec3(off, s.edge);
  vec3 line = clamp((HALF + 0.5 * px3 - off3) / px3, 0.0, 1.0) * min(vec3(1.0), 2.0 * HALF / px3), wear = exp(-off3 / 0.045) * smoothstep(0.12, 0.03, px3);
  vec2 cell = floor(uv) + float(s.more.w & 1023u) * 7.0;
  float h = lifeTileHash(cell), h2 = lifeTileHash(cell + 31.7);
  float gone = smoothstep(0.7, 0.2, max(px.x * per.x, px.y * per.y)); // slabs under two pixels
  // a few were laid again, darker or paler; the stains stop at the joints, as each slab was poured by itself
  float tone = 1.0 + gone * (0.13 * (h - 0.5) + (h2 > 0.94 ? -0.13 : h2 < 0.05 ? 0.07 : 0.0));
  tone *= 1.0 + 0.34 * (lifeN(p / 3.1 + 9.0 * vec2(h, h2)).r - 0.5);
  // each brushed by itself, across the path: its own piece of the relief (the blur where the pieces meet is lost in the joint)
  vec4 g = texture(lifeRelief, vec3(vec2(f.y / per.y, f.x / per.x) / ${TILE.concrete.toFixed(1)} + vec2(h, h2), 1.0));
  tone *= 1.0 + 0.45 * (g.a - 0.5);
  tone *= (1.0 - 0.62 * max(max(line.x, line.y), line.z)) * (1.0 - 0.13 * max(max(wear.x, wear.y), wear.z));
  // downhill to the joint over its worn edge
  vec2 dip = -side * smoothstep(0.022, 0.006, off) * smoothstep(0.03, 0.01, px) * 0.45;
  vec2 lie = (vec2(h, h2) - 0.5) * 0.03 * gone;
  g.xy = (g.xy - 0.5) * lifeSteep;
  vec2 e = dip + lie + g.yx;
  t += k * (e.x * a / per.x + e.y * b / per.y);
  return mix(1.0, tone, k);
}`;
