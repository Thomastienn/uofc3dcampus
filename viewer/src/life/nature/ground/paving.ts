// Slabs near the eye on High: joints across each path and along its edges (frames.ts), or on one grid over a square, each with worn
// edges the low sun catches; every slab a little out of level, its own tone, brushed and stained by itself.
import { FIELDS, SLAB } from "./frames.ts";
import { TILE } from "./relief.ts";

export const PAVING_GLSL = `
uniform highp usampler2D lifeFrames;
uniform vec4 lifeFrameBox; // min x, min z, cells along x and z (0: none yet)
float lifeFrameAt(uint k, int i) {
  int n = (int(k) - 1) * ${FIELDS} + i, w = int(lifeFrameBox.z);
  return uintBitsToFloat(texelFetch(lifeFrames, ivec2(n % w, int(lifeFrameBox.w) + n / w), 0).r);
}
// the slabs at p: uv in slabs, a and b the gradients of u and v; returns the path piece's number, 0 on the squares' grid
uint lifeFrame(vec2 p, out vec2 uv, out vec2 a, out vec2 b) {
  uv = p / ${SLAB.toFixed(1)}, a = vec2(${(1 / SLAB).toFixed(5)}, 0.0), b = a.yx;
  ivec2 c = ivec2(floor(p - lifeFrameBox.xy - 0.5));
  if (min(c.x, c.y) < 0 || c.x + 1 >= int(lifeFrameBox.z) || c.y + 1 >= int(lifeFrameBox.w)) return 0u;
  uint got = 0u, was = 0u;
  float best = 1.0;
  for (int i = 0; i < 4; i++) {
    uint k = texelFetch(lifeFrames, c + ivec2(i & 1, i >> 1), 0).r;
    if (k == 0u || k == was) continue;
    was = k;
    vec2 g = vec2(lifeFrameAt(k, 0), lifeFrameAt(k, 1)), q = lifeFrameAt(k, 3) * vec2(-g.y, g.x);
    float n = lifeFrameAt(k, 5), v = dot(p, q) + lifeFrameAt(k, 4);
    // the widest path runs on where others cross or lie under it; of two as wide the nearer middle line wins, so the pieces of a
    // bend meet on their mitre and not along cells (frames.ts orders the cells the same way)
    float s = abs(v) / (n + 0.9) - (abs(v) < n + 0.4 ? n : 0.0);
    if (s >= best) continue;
    best = s;
    uv = vec2(dot(p, g) + lifeFrameAt(k, 2), v + n), a = g, b = q, got = k;
  }
  return got;
}
// c as slabs at p, t the ground's slope; k 1 near the eye to 0 far off; dx, dy: p's step to the next pixel
void lifeSlabs(vec2 p, vec2 dx, vec2 dy, float k, bool stones, inout vec3 c, inout vec2 t) {
  vec2 uv, a, b;
  uint id = lifeFrame(p, uv, a, b);
  if (stones) uv *= 3.0, a *= 3.0, b *= 3.0;
  vec2 per = vec2(length(a), length(b)), f = fract(uv), side = step(0.5, f) * 2.0 - 1.0; // side: which joint is the nearer
  vec2 off = min(f, 1.0 - f) / per; // m to it
  vec2 px = max(vec2(0.0015), (abs(vec2(dot(dx, a), dot(dx, b))) + abs(vec2(dot(dy, a), dot(dy, b)))) / per); // m a pixel
  const float HALF = 0.008; // m
  // as much of the pixel as the joint fills, so a far one pales instead of breaking up
  vec2 line = clamp((HALF + 0.5 * px - off) / px, 0.0, 1.0) * min(vec2(1.0), 2.0 * HALF / px), wear = exp(-off / 0.045) * smoothstep(0.12, 0.03, px);
  vec2 cell = floor(uv) + float(id % 1024u) * 7.0;
  float h = lifeTileHash(cell), h2 = lifeTileHash(cell + 31.7);
  float gone = smoothstep(0.7, 0.2, max(px.x * per.x, px.y * per.y)); // slabs under two pixels
  // a few were laid again, darker or paler; the stains stop at the joints, as each slab was poured by itself
  float tone = 1.0 + gone * (0.13 * (h - 0.5) + (h2 > 0.94 ? -0.13 : h2 < 0.05 ? 0.07 : 0.0));
  tone *= 1.0 + 0.34 * (lifeN(p / 3.1 + 9.0 * vec2(h, h2)).r - 0.5) + 0.16 * (lifeN(p.yx / 23.0).g - 0.5);
  vec4 g = texture(lifeRelief, vec3(dot(p, b) / per.y / ${TILE.concrete.toFixed(1)}, dot(p, a) / per.x / ${TILE.concrete.toFixed(1)}, 1.0));
  tone *= 1.0 + 0.45 * (g.a - 0.5);
  tone *= (1.0 - 0.62 * max(line.x, line.y)) * (1.0 - 0.13 * max(wear.x, wear.y));
  c *= mix(1.0, tone, k);
  // downhill to the joint over its worn edge
  vec2 dip = -side * smoothstep(0.022, 0.006, off) * smoothstep(0.03, 0.01, px) * 0.45;
  vec2 lie = (vec2(h, h2) - 0.5) * 0.03 * gone;
  g.xy = (g.xy - 0.5) * lifeSteep;
  vec2 e = dip + lie + g.yx;
  t += k * (e.x * a / per.x + e.y * b / per.y);
}`;
