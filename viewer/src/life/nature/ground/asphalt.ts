// Asphalt near the eye on High: crushed stone with relief under a worn binder, and the paint on it, gone first from the stones that
// stand proud.
import { MAP_KINDS } from "../../../map/ground/osmGround.ts";
import { toLinear } from "../kinds.ts";
import { TILE } from "./relief.ts";

const ROAD = [16, 8, 0].map((s) => toLinear(((MAP_KINDS.road.color >> s) & 255) / 255).toFixed(4)).join(", ");

export const ASPHALT_GLSL = `
// c as asphalt at p, t the ground's slope; k 1 near the eye to 0 far off, px: m a pixel
vec4 lifeStones(vec2 p) { return texture(lifeRelief, vec3(mat2(0.96, 0.28, -0.28, 0.96) * p / ${TILE.stones.toFixed(1)}, 0.0)); }
void lifeTarmac(vec2 p, float k, inout vec3 c, inout vec2 t) {
  vec4 s = lifeStones(p);
  // worn and patched over metres, softly: hard blotches read as mould
  float worn = lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 13.0).r + 0.6 * lifeN(mat2(0.28, -0.96, 0.96, 0.28) * p / 3.7).g - 0.8;
  c *= mix(1.0, (1.0 + 0.2 * worn) * max(0.25, 1.0 + 1.5 * (s.a - 0.5) + 0.9 * (s.b - 0.5)), k);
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
  vec3 bare = vec3(${ROAD}) * vec3(0.37, 0.36, 0.34) * (0.8 + 0.8 * (s.a - 0.5));
  c = mix(c, mix(c * (1.0 + 0.25 * (s.b - 0.5)), bare, 0.75 * gone), k);
  t += k * (mat2(0.96, -0.28, 0.28, 0.96) * (s.xy - 0.5)) * lifeSteep * 0.4;
}`;
