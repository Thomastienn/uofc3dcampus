// Mown grass near the eye on High: short leaves with relief over soft swells, its colour the painted lawn's with the aerial's broad
// tone in it. The aerial itself shows walls and roof edges on the lawn beside a building, as it was not taken from straight above.
import { SIZE, TILE } from "./relief.ts";

export const TURF_GLSL = `
// how far a spot of the aerial, seen as raw, is no lawn: bright blue (a roof, glass) or pale (a wall, a verge gone white). Dark blue
// is the photo's own shade, which cfUnshade() (light/grade.ts) turns green.
float lifeNoLawn(vec3 raw) {
  float bg = raw.b / max(raw.g, 1e-3), rg = raw.r / max(raw.g, 1e-3), light = dot(raw, vec3(0.2126, 0.7152, 0.0722));
  return max(smoothstep(0.82, 0.97, bg) * smoothstep(0.1, 0.24, light), smoothstep(0.7, 0.85, rg) * smoothstep(0.6, 0.8, bg));
}
// the colour of the lawn at p without its leaves: green gone to straw by the season, first where it is dry
vec3 lifeSward(vec2 p, float green) {
  float big = 0.6 * lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 43.0).r + 0.4 * lifeN(mat2(0.28, -0.96, 0.96, 0.28) * p / 17.0).g;
  // a lawn measures (0.06, 0.08, 0.028) (USGS splib05a): with less blue than that it goes mustard under a low sun
  vec3 c = mix(vec3(0.066, 0.096, 0.033), vec3(0.116, 0.138, 0.055), smoothstep(0.3, 0.75, big)); // by that ratio of red to green, or it is lime
  return mix(c, vec3(0.38, 0.33, 0.17), pow(1.0 - green, 1.3 - 0.6 * big));
}
// c with leaves and swells at p, t the ground's slope; k 1 near the eye to 0 far off, px: m a pixel
void lifeTurf(vec2 p, float px, float k, inout vec3 c, inout vec2 t) {
  // past the reach of the leaves: tufts, a tile of them always some 350 to 700 pixels wide, or a mown lawn is felt from 15 m on
  float mid = k * smoothstep(0.005, 0.014, px), z = log2(max(px, 0.004) * 350.0), tile = exp2(floor(z));
  if (mid > 0.0) {
    vec2 q = mat2(0.6, 0.8, -0.8, 0.6) * p / tile;
    float lod = log2(px * ${SIZE}.0 / tile);
    vec4 m = mix(textureLod(lifeRelief, vec3(q, 3.0), lod), textureLod(lifeRelief, vec3(0.5 * q, 3.0), lod - 1.0), fract(z));
    // and the leaves' own picture at that size: swells alone are a green blur beside sharp paving
    vec4 g = mix(textureLod(lifeRelief, vec3(1.7 * q.yx, 2.0), lod + 0.5), textureLod(lifeRelief, vec3(0.85 * q.yx, 2.0), lod - 0.5), fract(z));
    c *= mix(vec3(1.0), max((1.0 + 0.6 * (m.b - 0.5)) * (1.0 + 1.3 * (g.b - 0.5)), 0.3) * mix(vec3(0.86, 0.96, 0.9), vec3(1.14, 1.04, 1.1), 0.5 * (m.a + g.a)), mid);
    t += mid * lifeSteep * (mat2(0.6, -0.8, 0.8, 0.6) * (0.15 * (m.xy - 0.5) + 0.25 * (g.yx - 0.5)));
  }
  vec4 l = texture(lifeRelief, vec3(mat2(0.8, -0.6, 0.6, 0.8) * p / ${TILE.blades.toFixed(1)}, 2.0));
  vec4 s = texture(lifeRelief, vec3(mat2(0.96, 0.28, -0.28, 0.96) * p / ${TILE.tufts.toFixed(1)}, 3.0));
  vec4 w = texture(lifeRelief, vec3(mat2(0.28, -0.96, 0.96, 0.28) * p / ${(TILE.tufts * 2.6).toFixed(1)}, 3.0));
  float tone = (1.0 + 1.9 * max(l.b - 0.5, -0.28)) * (1.0 + 0.7 * (s.b - 0.5) + 0.5 * (w.b - 0.5));
  // young leaves yellower, old ones bluer
  vec3 hue = mix(vec3(0.75, 0.93, 0.85), vec3(1.25, 1.07, 1.15), clamp(0.5 + 1.1 * (l.a - 0.5) + 0.8 * (w.a - 0.5), 0.0, 1.0));
  c *= mix(vec3(1.0), max(tone, 0.2) * hue, k);
  t += k * lifeSteep * (mat2(0.8, 0.6, -0.6, 0.8) * (l.xy - 0.5) * 1.0 + mat2(0.96, -0.28, 0.28, 0.96) * (s.xy - 0.5) * 0.25);
}`;
