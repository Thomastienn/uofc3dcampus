// Asphalt near the eye on High: crushed stone with relief under a worn binder, and the paint on it, gone first from the stones that
// stand proud. Over metres it is as traffic leaves it: darker where the tyres run along each lane, paler between, a tone of its own for each
// pass of the paver with a faint seam beside it, and a darker tone where cars stand and drip (frames.ts has the lanes and lots).
import { MAP_KINDS } from "../../../map/ground/osmGround.ts";
import { toLinear } from "../kinds.ts";
import { AREA, ROAD as OF_ROAD } from "./frames.ts";
import { TILE } from "./relief.ts";

const ROAD = [16, 8, 0].map((s) => toLinear(((MAP_KINDS.road.color >> s) & 255) / 255).toFixed(4)).join(", ");

export const ASPHALT_GLSL = `
float lifeBump(float x) { x = max(0.0, 1.0 - 0.36 * x * x); return x * x; } // near enough exp(-x * x), and cheaper
// how used the asphalt is at p, over metres: what its tone is multiplied by. s: the road's claim, if it is one's; px: m a pixel
float lifeUsed(LifeClaim s, vec2 p, float px) {
  // worn and patched over metres, softly: hard blotches read as mould
  vec2 few = lifeN(mat2(0.28, -0.96, 0.96, 0.28) * p / 23.0).rg - 0.5, mid = lifeN(mat2(0.6, -0.8, 0.8, 0.6) * p / 4.7).rg - 0.5;
  float tone = 0.8 + 0.28 * few.r + 0.16 * few.g + 0.16 * mid.r + 0.06 * mid.g;
  if ((s.more.x & ${OF_ROAD}u) == 0u) return tone;
  float wander = few.r, much = few.g + 0.5; // nobody drives dead straight, nor wears all of it alike
  if ((s.more.x & ${AREA}u) != 0u) {
    // a lot: double rows of stalls 11 m deep, 7 m between them, as the cars were set out (osmGround.ts park())
    float q = mod(s.uv.y, 18.0), side = q < 5.5 ? 2.0 : 9.0, x = abs(q - 14.5 + wander), stall = floor(s.uv.x / 2.7);
    tone *= 1.0 - 0.12 * lifeBump((x - 1.5) / 0.7) * smoothstep(0.0, 1.0, s.edge);
    vec2 h = vec2(lifeTileHash(vec2(stall, floor(s.uv.y / 18.0) * 2.0 + side)), lifeTileHash(vec2(side + stall, 7.0))), d = vec2(s.uv.x - (stall + 0.4 + 0.2 * h.y) * 2.7, (q - side - 1.5 * h.y) * 0.7);
    return tone * (1.0 - 0.2 * h.x * h.x * step(q, 11.0) * exp(-dot(d, d) / 0.5));
  }
  float lanes = float(s.more.z), wide = (s.n - 1.0) / lanes, at = (s.uv.y - 0.5) / wide, lane = clamp(floor(at), 0.0, lanes - 1.0), x = (at - lane - 0.5) * wide;
  float seed = lane + float(s.more.w & 1023u) * 3.1, mine = smoothstep(0.0, 1.0, s.edge); // where another road takes over, its lanes fade
  float drift = abs(x + 0.35 * wander);
  tone *= 1.0 + mine * (0.08 * lifeBump(drift / 0.45) - 0.13 * (0.7 + 1.2 * much) * lifeBump((drift - 0.86) / 0.34));
  tone *= 1.0 - 0.13 * mine * lifeBump(x / 0.3) * smoothstep(0.5, 0.75, much); // drips along the middle
  // each pass of the paver, a lane wide, has its own tone, and a seam beside it but not at the kerb
  tone *= 1.0 + 0.09 * mine * (lifeTileHash(vec2(seed, 3.0)) - 0.5);
  float seam = at < 0.1 || at > lanes - 0.1 ? 1.0 : min(at - lane, lane + 1.0 - at) * wide + 0.02 * mid.r;
  return tone * (1.0 - 0.3 * mine * clamp((0.009 + 0.5 * px - seam) / px, 0.0, 1.0) * min(1.0, 0.018 / px));
}
// c as asphalt at p, t the ground's slope; k 1 near the eye to 0 far off
vec4 lifeStones(vec2 p) { return texture(lifeRelief, vec3(mat2(0.96, 0.28, -0.28, 0.96) * p / ${TILE.stones.toFixed(1)}, 0.0)); }
void lifeTarmac(vec2 p, float k, inout vec3 c, inout vec2 t) {
  vec4 s = lifeStones(p);
  c *= mix(1.0, max(0.25, 1.0 + 1.15 * (s.a - 0.5) + 0.8 * (s.b - 0.5)), k);
  t += k * (mat2(0.96, -0.28, 0.28, 0.96) * (s.xy - 0.5)) * lifeSteep * 0.8;
}
// c as loose gravel or packed earth: bigger stones, all of them proud, no binder
void lifeGravel(vec2 p, float k, inout vec3 c, inout vec2 t) {
  vec4 s = lifeStones(p * 0.5), f = lifeStones(p.yx * 1.3);
  c *= mix(1.0, max(0.25, 1.0 + 1.1 * (s.a - 0.5) + 1.3 * (s.b - 0.5) + 0.6 * (f.b - 0.5)), k);
  t += k * (mat2(0.96, -0.28, 0.28, 0.96) * (s.xy - 0.5)) * lifeSteep;
}
// c as paint on the asphalt: whole where thick, thin over whole stretches, and through to the stone at the high grains
void lifeWornPaint(vec2 p, float k, inout vec3 c, inout vec2 t) {
  vec4 s = lifeStones(p);
  float thin = lifeN(mat2(0.6, -0.8, 0.8, 0.6) * p / 2.9).r + 0.5 * lifeN(p / 0.61).g - 0.75; // about -0.4 to 0.4
  float gone = smoothstep(0.02, 0.3, s.b - 0.5 + 0.55 * thin);
  vec3 bare = vec3(${ROAD}) * vec3(0.37, 0.36, 0.34) * (0.56 + 0.8 * (s.a - 0.5));
  c = mix(c, mix(c * (1.0 + 0.25 * (s.b - 0.5)), bare, 0.75 * gone), k);
  t += k * (mat2(0.96, -0.28, 0.28, 0.96) * (s.xy - 0.5)) * lifeSteep * 0.4;
}`;
