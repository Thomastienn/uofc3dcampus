// Reads in the shader what frames.ts laid out: whose slabs or lanes lie at a spot, where on them it is, and how far the next one's begin.
import { AREA, FAR, ROAD, SOFT0, SOFT1 } from "./frames.ts";
import { SLAB } from "./runs.ts";

export const CLAIMS_GLSL = `
uniform highp usampler2D lifeFrames;
uniform vec4 lifeFrameBox; // min x, min z, blocks of 2 x 2 m along x and z (0: none yet)
uniform float lifeFrameRoads; // the first claim that is a road's or a lot's
// uv: slabs, or metres on a road; a, b: the gradients of u and v; edge: m to the next claim; n: how far v goes; more: its flags, colour, lanes, run
struct LifeClaim { vec2 uv, a, b; float edge, n; uvec4 more; };
ivec2 lifeFrameAt(uint i) {
  float row = floor((float(i) + 0.5) / lifeFrameBox.z); // whole numbers divide slowly; exact up to some millions
  return ivec2(float(i) - row * lifeFrameBox.z, lifeFrameBox.w + row);
}
// the first claim on p of its kind (${ROAD}: roads and lots, 0: slabs); false: nobody's, c is then on the campus grid
bool lifeClaim(vec2 p, uint kind, out LifeClaim c) {
  c = LifeClaim(p / ${SLAB.toFixed(1)}, vec2(${(1 / SLAB).toFixed(5)}, 0.0), vec2(0.0, ${(1 / SLAB).toFixed(5)}), ${FAR.toFixed(1)}, 0.0, uvec4(0u));
  vec2 at = p - lifeFrameBox.xy;
  ivec2 cell = ivec2(floor(at)), high = 2 * ivec2(lifeFrameBox.zw);
  if (min(cell.x, cell.y) < 0 || cell.x >= high.x || cell.y >= high.y) return false;
  uint list = texelFetch(lifeFrames, cell >> 1, 0)[(cell.x & 1) + 2 * (cell.y & 1)], n = list & 15u;
  list >>= 4;
  bool any = false;
  for (uint i = 0u; i < n; i++) {
    uvec4 l = uvec4(list, 0u, 0u, 0u);
    if (n > 1u) l = texelFetch(lifeFrames, lifeFrameAt(list + i), 0);
    if ((float(l.x) >= lifeFrameRoads) != (kind == ${ROAD}u)) continue;
    any = true;
    ivec2 o = lifeFrameAt(4u * l.x);
    uvec4 more = texelFetch(lifeFrames, o + ivec2(3, 0), 0);
    vec4 f0 = uintBitsToFloat(texelFetch(lifeFrames, o, 0)), f1 = uintBitsToFloat(texelFetch(lifeFrames, o + ivec2(1, 0), 0)), f2 = uintBitsToFloat(texelFetch(lifeFrames, o + ivec2(2, 0), 0));
    vec2 to = vec2(f0.w, f1.x);
    float s = dot(to, p) + f1.y;
    c.uv = vec2((dot(f0.xy, p) + f0.z) / s, dot(f1.zw, p) + f2.x);
    c.a = (f0.xy - c.uv.x * to) / s, c.b = f1.zw, c.n = f2.y, c.more = more;
    float off; // m outside it
    if ((more.x & ${AREA}u) != 0u) {
      vec4 d = vec4(unpackSnorm2x16(l.y), unpackSnorm2x16(l.z)) * ${FAR.toFixed(1)};
      vec2 f = fract(at);
      off = n == 1u ? -${FAR.toFixed(1)} : -mix(mix(d.x, d.y, f.x), mix(d.z, d.w, f.x), f.y);
      if (off < 0.0) c.edge = min(c.edge, -off);
    } else {
      vec2 per = vec2(length(c.a), length(c.b)), ends = vec2(f2.z - c.uv.x, c.uv.x - f2.w) / per.x;
      float side = max(-c.uv.y, c.uv.y - f2.y) / per.y, end = max(ends.x, ends.y);
      bool soft = (more.x & (ends.x > ends.y ? ${SOFT0}u : ${SOFT1}u)) != 0u; // the run goes on there, no edge
      if (soft && end > 0.0005) continue;
      off = soft ? side : max(side, end);
      if (off < 0.0 && kind == ${ROAD}u) c.edge = min(c.edge, -off); // a slab's own edge is a joint already
    }
    if (off <= 0.0) return true;
    c.edge = min(c.edge, off);
  }
  return any;
}`;
