// Asphalt near the eye on High: crushed stone with relief under a worn binder, and the paint on it, gone first from the stones that
// stand proud. Over metres it is as traffic leaves it: darker where the tyres run along each lane, paler between, a tone of its own for each
// pass of the paver with a faint seam beside it, and a darker tone where cars stand and drip (frames.ts has the lanes and lots).
import { MAP_KINDS } from "../../../map/ground/osmGround.ts";
import { toLinear } from "../kinds.ts";
import { AREA, ROAD as OF_ROAD } from "./frames.ts";
import { TILE } from "./relief.ts";

const ROAD = [16, 8, 0].map((s) => toLinear(((MAP_KINDS.road.color >> s) & 255) / 255).toFixed(4)).join(", ");

export const ASPHALT_GLSL = `
float lifeBump(float x) { return exp(-x * x); }
// how used the road is at p, over metres: what its tone is multiplied by. px: m a pixel
float lifeUsed(vec2 p, float px, bool road) {
  float broad = lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 47.0).r + 0.7 * lifeN(mat2(0.28, -0.96, 0.96, 0.28) * p / 15.0).g - 0.85, mid = lifeN(mat2(0.6, -0.8, 0.8, 0.6) * p / 5.3).r - 0.5;
  float tone = 0.8 + 0.3 * broad + 0.16 * mid;
  LifeClaim s;
  if (!road || !lifeClaim(p, ${OF_ROAD}u, s)) return tone;
  float wander = lifeN(vec2(s.uv.x / 31.0, float(s.more.w % 97u) * 0.37)).r - 0.5; // nobody drives dead straight
  if ((s.more.x & ${AREA}u) != 0u) {
    // a lot: double rows of stalls 11 m deep, 7 m between them, as the cars were set out (osmGround.ts park())
    float q = mod(s.uv.y, 18.0), side = q < 5.5 ? 2.0 : 9.0, x = abs(q - 14.5 + wander), stall = floor(s.uv.x / 2.7);
    tone *= 1.0 - 0.12 * lifeBump((x - 1.5) / 0.7) * smoothstep(0.0, 1.0, s.edge);
    vec2 h = vec2(lifeTileHash(vec2(stall, floor(s.uv.y / 18.0) * 2.0 + side)), lifeTileHash(vec2(side + stall, 7.0))), d = vec2(s.uv.x - (stall + 0.4 + 0.2 * h.y) * 2.7, (q - side - 1.5 * h.y) * 0.7);
    return tone * (1.0 - 0.2 * h.x * h.x * step(q, 11.0) * exp(-dot(d, d) / 0.5));
  }
  float lanes = float(s.more.z), wide = (s.n - 1.0) / lanes, at = (s.uv.y - 0.5) / wide, lane = clamp(floor(at), 0.0, lanes - 1.0), x = (at - lane - 0.5) * wide;
  float seed = lane + float(s.more.w % 977u) * 3.1, along = smoothstep(0.0, 1.0, s.edge); // where another road takes over, its lanes fade
  float drift = abs(x + 0.35 * wander);
  tone *= 1.0 + along * (0.08 * lifeBump(drift / 0.45) - 0.13 * (0.7 + 1.2 * lifeN(vec2(s.uv.x / 41.0, seed * 0.29)).r) * lifeBump((drift - 0.86) / 0.34));
  tone *= 1.0 - 0.13 * along * lifeBump(x / 0.3) * smoothstep(0.5, 0.75, lifeN(vec2(s.uv.x / 23.0, seed * 0.13)).g); // drips along the middle
  // passes of the paver, a lane wide and some 60 m long
  float pass = s.uv.x / 60.0 + lifeTileHash(vec2(seed, 3.0));
  tone *= 1.0 + 0.09 * (lifeTileHash(vec2(floor(pass), seed)) - 0.5);
  vec2 seam = vec2(min(at - lane, lane + 1.0 - at) * wide + 0.02 * (lifeN(vec2(s.uv.x / 3.0, seed)).r - 0.5), min(fract(pass), 1.0 - fract(pass)) * 60.0);
  if (at < 0.1 || at > lanes - 0.1) seam.x = 1.0; // the kerb is no seam
  vec2 line = clamp((0.009 + 0.5 * px - seam) / px, 0.0, 1.0) * min(1.0, 0.018 / px);
  return tone * (1.0 - 0.3 * max(line.x, line.y));
}
// c as asphalt at p, t the ground's slope; k 1 near the eye to 0 far off
vec4 lifeStones(vec2 p) { return texture(lifeRelief, vec3(mat2(0.96, 0.28, -0.28, 0.96) * p / ${TILE.stones.toFixed(1)}, 0.0)); }
void lifeTarmac(vec2 p, float k, inout vec3 c, inout vec2 t) {
  vec4 s = lifeStones(p);
  // worn and patched over metres, softly: hard blotches read as mould
  float worn = lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 13.0).r + 0.6 * lifeN(mat2(0.28, -0.96, 0.96, 0.28) * p / 3.7).g - 0.8;
  c *= mix(1.0, (1.0 + 0.12 * worn) * max(0.25, 1.0 + 1.15 * (s.a - 0.5) + 0.8 * (s.b - 0.5)), k);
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
