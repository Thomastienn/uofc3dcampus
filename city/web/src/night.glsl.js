// Night in both graphics worlds (viewer/src/life/light/night.ts and light.glsl.js): lit rooms behind the windows, and the street lamps'
// light on what stands under them.

// A pane is where the eye's ray enters a box room 5 m wide, a 4 m storey high and 6 m deep; what the ray meets in it is what shows. The boxes
// stand in the building's own frame along its x or y, never along the wall's own direction: that turns along a curved wall, and with it
// every room would jump.
export const ROOMS = `
float roomHash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
/** Light out of a window, about 0 to 1. p: metres in the building's frame, z up from its ground floor; n: the way the pane faces;
 *  d: the eye's ray, inward; seed: the building's. */
vec3 rooms(vec3 p, vec3 n, vec3 d, float seed) {
  if (abs(n.z) > .75) return vec3(1., .68, .36) * .1; // a skylight: the glow of what is under it
  bool alongX = abs(n.y) > abs(n.x) * 1.07; // a hair off 45 degrees, where whole walls stand
  const vec3 S = vec3(5., 4., 6.);
  vec2 q = vec2(alongX ? p.x : p.y, p.z), px = max(fwidth(q), vec2(1e-4)), c = floor(q / S.xy), f = q - c * S.xy;
  float side = seed + (alongX ? 11. : 23.) + (dot(n.xy, vec2(1.)) > 0. ? 5. : 0.);
  // most of a storey goes together, as open floors and corridors do; an empty room still gets the corridor's light
  float a = roomHash(vec3(c, side)), b = roomHash(vec3(c.yx, side + 13.)), storey = roomHash(vec3(c.y, seed, 3.));
  float busy = smoothstep(.25, .75, storey);
  float level = a < mix(.45, .95, busy) ? mix(.62, .85, busy) + .15 * b : a > .96 ? .08 : .3;
  vec3 tint = mix(vec3(1., .6, .26), vec3(1., .76, .46), .7 * roomHash(vec3(seed, 5., 9.)) + .3 * b);
  // the ray through the room
  vec3 r = vec3(alongX ? d.x : d.y, d.z, max(-dot(d.xy, normalize(n.xy)), .08));
  vec3 far = vec3((r.x > 0. ? S.x - f.x : f.x) / max(abs(r.x), 1e-4), (r.y > 0. ? S.y - f.y : f.y) / max(abs(r.y), 1e-4), S.z / r.z);
  float t = min(far.x, min(far.y, far.z));
  vec3 h = vec3(f, 0.) + r * t;
  float s;
  if (t == far.y) s = r.y > 0. ? .7 + 1.6 * smoothstep(.62, .7, abs(fract(h.z / 2.4) - .5) * 2.) * smoothstep(.5, .7, h.x) * smoothstep(.5, .7, S.x - h.x) : .26; // ceiling lights; floor
  else s = (t == far.x ? .5 : .58) * (.4 + .7 * h.y / S.y) * (h.y < 1.1 ? .62 : 1.); // walls, darker behind the desks
  s *= 1. - .35 * h.z / S.z;
  float blind = step(.72, fract(a * 13.)) * step(S.y * (.35 + .5 * fract(b * 17.)), f.y);
  s = mix(s, .5, blind);
  // from afar a room is one even light, and a whole wall of them their mean, so nothing shimmers
  float w = max(px.x, px.y);
  s = mix(s, .5, smoothstep(.15, .6, w));
  vec2 edge = smoothstep(vec2(0.), px + .02, min(f, S.xy - f) - vec2(.05, .16)); // the wall between two rooms, the slab between two storeys
  s *= mix(edge.x * edge.y, .85, smoothstep(.15, .6, w));
  return mix(level, .66, smoothstep(1.2, 4., w)) * tint * s;
}`;


// The lamps' light is a map, a texel per square metre of campus (viewer/src/life/light/lampLight.ts fills it): red how much light,
// green the height of the lamp's head, over which it throws none.
export const RECT = [-850, -780, 1856, 1568]; // app x, z, width, depth, m: every lamp and its reach (lampLight.test.ts)
export const BASE = -64, SPAN = 192;
export const LAMPLIGHT = `
/** Lamplight at p (the app's metres, y up) on a surface facing up this much (-1 to 1). */
vec3 lampAt(sampler2D map, vec3 p, float up) {
  vec2 l = texture(map, (p.xz - vec2(${RECT[0]}, ${RECT[1]})) / vec2(${RECT[2]}, ${RECT[3]})).rg;
  return vec3(1., .62, .32) * l.r * (.55 + .45 * up) * (1. - smoothstep(-1.5, .5, p.y - l.g * float(${SPAN}) - float(${BASE})));
}`;
