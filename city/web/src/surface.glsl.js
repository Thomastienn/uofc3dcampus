// Ground and buildings. Output alpha = share of the light that is ambient, so contact shading darkens only that part.
import { HEAD, LIGHT, PHOTO } from "./light.glsl.js";

export const VERT = /* glsl */ `
precision highp float;
in vec4 position; in vec2 uv; in vec4 normal; in vec4 color; in vec4 aUv;
uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix;
out vec3 vP; out vec2 vUv; out vec4 vC; flat out vec3 vN; flat out int vId; out vec3 vNs;
void main() {
  vUv = aUv.xy + uv * aUv.zw; vC = color; vNs = vN = normal.xyz; vId = int(normal.w * 127. + .5);
  vP = (modelMatrix * vec4(position.xyz, 1)).xyz; vec4 q = modelViewMatrix * vec4(position.xyz, 1);
  #ifndef GROUND
  q.xyz *= 1. - float(vId) * 4e-6; // coplanar parts of different materials: fixed order instead of flicker
  #endif
  gl_Position = projectionMatrix * q;
}`;

export const DEPTH_VERT = /* glsl */ `
precision highp float;
in vec4 position; uniform mat4 modelViewMatrix, projectionMatrix;
void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xyz, 1); }`;
export const DEPTH_FRAG = `precision highp float; out vec4 o; void main() { o = vec4(1); }`;

export const GROUND = HEAD + LIGHT + PHOTO + /* glsl */ `
in vec3 vP; in vec3 vNs; out vec4 o;
uniform sampler2D tFlatS, tFlatM; uniform sampler2DArray tDif, tNor;
void main() {
  vec3 N = normalize(vNs), V = uCam - vP; float d = length(V); V /= d;
  vec2 dx = dFdx(vP.xy), dy = dFdy(vP.xy); vec3 c = photo(vP.xy, dx, dy);
  float m = max(abs(vP.x), abs(vP.y)); vec4 cls = m < 1690. ? texture(tFlatS, mapUv(vP.xy, 1700.)) : m < 6690. ? texture(tFlatM, mapUv(vP.xy, 6700.)) : vec4(0);
  float rough = .92, w = smoothstep(.3, .7, cls.a), green = max(max(cls.r, cls.g), smoothstep(.0, .02, c.g - max(c.r, c.b)) * (1. - cls.b));
  if (uCold.z > 0.) c = mix(c, max(lum(c), .06) * vec3(1.35, 1.12, .66), uCold.z * green); // dry lawns
  if (uCold.y > 0.) { c = mix(c, vec3(.52, .59, .65), w * uCold.y); w *= 1. - .9 * uCold.y; }
  // close up the photo runs out of pixels: add grain that fits the land class
  float nearK = smoothstep(260., 30., d);
  if (nearK > 0. && w < .5) {
    float g = max(cls.r, cls.g);
    float a = vnoise(vec3(vP.xy * 9., 1.)) * .5 + vnoise(vec3(vP.xy * 27., 2.)) * .5, b = vnoise(vec3(vP.xy * 1.7, 3.));
    float grit = lum(texture(tDif, vec3(vP.xy / 1.6, 2.)).rgb) / .18;
    c *= mix(1., mix(mix(.80, 1.2, grit * .5), .45 + 1.1 * a * (.7 + .6 * b), g), nearK);
    float pave = nearK * (1. - g) * smoothstep(60., 8., d); if (pave > 0.) { // asphalt and concrete grain
      vec3 u = vec3(vP.xy / 1.3, 2.), u2 = vec3(mat2(.8, .6, -.6, .8) * vP.xy / .47, 2.); float av = max(lum(textureLod(tDif, u, 9.).rgb), .02); c *= mix(1., clamp(.5 * (lum(texture(tDif, u).rgb) + lum(texture(tDif, u2).rgb)) / av, .4, 1.7), pave * .55) * mix(1., .86 + .28 * fbm(vec3(vP.xy * .6, 4.)), pave);
      N = normalize(N + pave * .45 * vec3(texture(tNor, u).xy * 2. - 1., 0));
    }
    N = normalize(N + nearK * g * .35 * (vec3(vnoise(vec3(vP.xy * 14., 5.)), vnoise(vec3(vP.xy * 14., 7.)), .5) - .5));
  }
  if (uCold.w > 0.) { // fallen leaves: single ones near by, a tint further out
    float lie = uCold.w * max(cls.r * .5, cls.g) * smoothstep(.35, .7, fbm(vec3(vP.xy / 9., 6.))), r = hash13(vec3(floor(vP.xy * 9.), 3.));
    c = mix(c, mix(vec3(.50, .33, .05), vec3(.36, .15, .03), fract(r * 17.)) * (.6 + .6 * fract(r * 71.)), mix(lie * .55, step(1. - lie * .7, r), smoothstep(60., 15., d)));
  }
  float swept = cls.b;
  if (uCold.x > 0. && m < 1690.) { // the plow's edge is ragged, the land map's is in 1 m steps
    vec2 j = vec2(vnoise(vec3(vP.xy * 1.3, 11.)), vnoise(vec3(vP.xy * 1.3, 12.))) - .5; swept = smoothstep(.25, .75, texture(tFlatS, mapUv(vP.xy + j * .7, 1700.)).b);
    c = mix(c, vec3(.40, .41, .42) * (.75 + .5 * fbm(vec3(vP.xy * .5, 13.))), .75 * min(uCold.x * 1.5, 1.) * swept); // packed snow and grit on the paving; hides the photo's summer shade too
  }
  float white = m < 6690. ? snowAt(vP, 1., mix(mix(.9, 1., uCold.x), .12, swept) * (1. - w)) : snowAt(vP, 1., mix(.85, 1., uCold.x));
  white = max(white, .65 * uCold.x * uNewSnow.x * swept * (1. - w)); // while it snows the plows are behind
  if (white > 0.) { c = mix(c, SNOW * (.9 + .1 * vnoise(vec3(vP.xy * .7, 8.))), white); N = normalize(mix(N, normalize(vNs), white * .7)); }
  float sv, op; vec3 amb = ambient(vP, N, sv, op);
  float sh = m < 6690. ? sunShadow(vP, N, 1.) : 1.; float nl = max(dot(N, SUN), 0.);
  vec3 A = c * amb + amb * .25 * fresnel(.04, max(dot(N, V), 0.)), D = c * SUNE / PI * nl * sh + SUNE * sh * .04 * ggx(N, V, SUN, .92);
  if (w > 0.) {
    vec3 q = vec3(vP.xy * .35, uFrame * 0.); float e = .6, k = .05 * smoothstep(1800., 100., d) + .012; // ripples flatten out with distance
    float h0 = fbm(q), hx = fbm(q + vec3(e, 0, 0)), hy = fbm(q + vec3(0, e, 0)); vec3 n = normalize(vec3((h0 - hx) * k * 3., (h0 - hy) * k * 3., 1));
    float f = fresnel(.02, max(dot(n, V), 0.)); vec3 R = reflect(-V, n); R.z = abs(R.z);
    vec3 wc = mix(c, vec3(.03, .09, .12), .55) * .55; vec3 r = mirror(vP, R, 1.5, op);
    A = mix(A, wc * amb * (1. - f) + r * f, w); D = mix(D, wc * SUNE / PI * nl * sh + SUNE * sh * f * ggx(n, V, SUN, .16) / max(nl, .05) * nl, w);
  }
  D += c * street(vP, N);
  vec3 t = A + D; o = vec4(haze(t, d), 2. + clamp(lum(A) / max(lum(t), 1e-5), 0., 1.) * (1. - w)); // 2: the ground, for the app's map modes (post.js)
}`;

export const ROOM = /* glsl */ `
/** Parallax room behind a pane. uv in rooms, s = room size in metres, d = view direction into the wall. */
vec3 room(vec2 uv, vec2 s, vec3 d, float seed, float light) {
  vec3 p = vec3(fract(uv) * s, 0), inv = 1. / (abs(d) + 1e-4); float D = 5. + 3. * fract(seed * 7.3);
  vec3 b = vec3(d.x > 0. ? s.x - p.x : p.x, d.y > 0. ? s.y - p.y : p.y, D) * inv; float t = min(b.x, min(b.y, b.z)); vec3 h = p + d * t;
  vec3 wall = mix(vec3(.42, .40, .37), vec3(.30, .33, .36), fract(seed * 3.1)); vec3 c = t == b.y ? (d.y > 0. ? vec3(.5) : vec3(.16, .14, .12)) : t == b.z ? wall * .8 : wall;
  float lamp = t == b.y && d.y > 0. ? step(.35, fract(h.z / 2.4)) * step(fract(h.z / 2.4), .5) * step(.2, fract(h.x / 2.2)) : 0.;
  float desk = t == b.z && h.y < 1.1 ? .45 : 1.;
  return c * desk * (exp(-h.z * .42) * 1.1 + .05) + (fract(seed * 11.7) > .55 ? vec3(1., .93, .8) * (lamp * 1.6 + c * .13) : vec3(0)) * light;
}
`;

export const BUILDING = HEAD + LIGHT + PHOTO + ROOM + /* glsl */ `
in vec3 vP; in vec2 vUv; in vec4 vC; flat in vec3 vN; flat in int vId; out vec4 o;
uniform sampler2DArray tDif, tNor;
float pulse(float a, float b, float x, float w) { // box-filtered window stripe, so far facades do not shimmer
  w = max(w, 1e-4); float x0 = x - w * .5, x1 = x + w * .5;
  #define INT(q) (floor(q) * (b - a) + clamp(fract(q) - a, 0., b - a))
  return clamp((INT(x1) - INT(x0)) / w, 0., 1.);
}
void main() {
  vec3 N = normalize(vN), V = uCam - vP; float d = length(V); V /= d; if (dot(N, V) < 0.) N = -N;
  vec2 dx = dFdx(vUv), dy = dFdy(vUv), fw = abs(dx) + abs(dy); vec3 col = vC.rgb * vC.rgb; int id = vId;
  float rough = .85, metal = 0., f0 = .04, glass = 0.; vec3 base = col, inside = vec3(0), Ng = N, lamp = vec3(0); float seed = vC.a;
  if (id == 6 || id == 7 || id == 9) { base = photo(vUv, dx, dy); rough = .9; }
  else if (id == 0) {
    vec2 cell = floor(vUv); vec3 r = hash33(vec3(cell, floor(seed * 251.) + 7.)); float far = smoothstep(.5, 1.6, max(fw.x, fw.y));
    vec3 dark = col * mix(.25 + .6 * r.x, .55, far); float blind = step(.80, r.x) * .65; base = mix(dark, vec3(.50, .49, .45), mix(blind, .13, far));
    N = normalize(N + (r - .5) * .035 * (1. - far)); glass = 1.; rough = .06; f0 = .096;
    vec3 T = normalize(cross(vec3(0, 0, 1), Ng) + 1e-5); vec3 px = dFdx(vP), py = dFdy(vP);
    vec2 m = vec2(length(vec2(dot(px, T), dot(py, T))) / max(length(vec2(dx.x, dy.x)), 1e-6), length(vec2(px.z, py.z)) / max(length(vec2(dx.y, dy.y)), 1e-6)); // metres per cell
    float near = smoothstep(900., 350., d) * step(abs(Ng.z), .5); lamp = lamplit(vec3(vP.xy, vUv.y * 4.), Ng, V, floor(seed * 96.));
    if (near > 0. && blind == 0.) {
      vec2 q = vec2(dot(dFdx(vP), T) * dx.x + dot(dFdy(vP), T) * dy.x < 0. ? -vUv.x : vUv.x, vUv.y); float k = floor(q.x / 3.);
      vec3 vd = vec3(dot(-V, T), -V.z, max(dot(V, Ng), .05)); float s = hash13(vec3(k, floor(q.y), floor(seed * 251.)));
      inside = mix(dark, room(vec2(q.x / 3., q.y), clamp(m * vec2(3., 1.), 1.5, 12.), vd, s, .55) * mix(vec3(.55), col / max(lum(col), .02) * .55, .5), near) * .7; base = dark * mix(1., .75, near);
    }
  } else if (id == 8) {
    vec2 q = vUv / vec2(2.9, 3.1), w = fw / vec2(2.9, 3.1); float win = pulse(.28, .78, q.x, w.x) * pulse(.34, .80, q.y, w.y) * step(0., q.y);
    float r = mix(hash13(vec3(floor(q), floor(seed * 251.))), .5, smoothstep(.4, 1.2, max(w.x, w.y)));
    base = mix(col, mix(vec3(.03, .045, .06), vec3(.14, .18, .21), r), win); glass = win; rough = mix(.8, .12, win); lamp = lamplit(vec3(vP.xy, vUv.y / 3.1 * 4.), Ng, V, floor(seed * 96.)) * win;
  } else if (id < 6 && id != 4) {
    float layer = id == 1 ? 0. : id == 2 ? 1. : id == 5 ? 2. : 3., sc = id == 1 ? 4. : id == 2 ? 2.2 : 3., st = id == 1 ? .6 : id == 2 ? .8 : id == 5 ? .7 : .4;
    vec3 u = vec3(vUv / sc, layer); float g = lum(texture(tDif, u).rgb), avg = lum(textureLod(tDif, u, 9.).rgb); base *= 1. - st + st * g / avg;
    vec3 n = texture(tNor, u).xyz * 2. - 1.; vec3 T = abs(N.z) > .9 ? vec3(1, 0, 0) : normalize(cross(vec3(0, 0, 1), N)); N = normalize(N * max(n.z, .2) + (T * n.x + cross(N, T) * n.y) * .7); rough = id == 5 ? .95 : .85;
  } else if (id == 4) { rough = .38; metal = .55; }
  if (id != 0 && id != 8 && id < 6) { // weathering: broad tone changes, streaks under edges
    base *= .78 + .42 * fbm(vP * .12 * vec3(1, 1, .6)); if (abs(Ng.z) < .5) base *= .93 + .14 * vnoise(vec3(dot(vP.xy, vec2(-Ng.y, Ng.x)) * 1.6, vP.z * .09, seed * 90.));
  }
  float white = snowAt(vP, Ng.z, 1.); if (white > 0.) { base = mix(base, SNOW, white); rough = mix(rough, .9, white); metal *= 1. - white; glass *= 1. - white; lamp *= 1. - white; inside *= 1. - white; }
  float sv, op; vec3 amb = ambient(vP, Ng, sv, op); float nl = max(dot(N, SUN), 0.), sh = dot(Ng, SUN) > 0. ? sunShadow(vP, Ng, 1.) : 0., nv = max(dot(N, V), 0.);
  float f = fresnel(f0, nv) * (1. - rough * .7); vec3 A = base * (1. - metal) * amb + inside * (amb * .9 + SUNE / PI * sh * .10), D = base * (1. - metal) * SUNE / PI * nl * sh;
  vec3 F = mix(vec3(f), base, metal);
  if (glass > .01 && d < 4000.) { vec3 R = reflect(-V, N); A = A * (1. - f * glass) + F * glass * mirror(vP, R, 0., op); }
  else { vec3 R = reflect(-V, N); A += F * mix(amb, sky(vec3(R.xy, abs(R.z)), 4.) * op, metal * .6 + .2) * .8; }
  D += SUNE * sh * F * min(ggx(N, V, SUN, max(rough, .10)), 60.) + lamp + base * (1. - metal) * street(vP, N);
  vec3 t = A + D; o = vec4(haze(t, d), clamp(lum(A) / max(lum(t), 1e-5), 0., 1.) * (1. - glass));
}`;

export const SKY_VERT = `in vec3 position; out vec2 vQ; void main() { vQ = position.xy; gl_Position = vec4(position.xy, 0, 1); }`;
export const SKY_FRAG = HEAD + LIGHT + PHOTO + /* glsl */ `
in vec2 vQ; out vec4 o; uniform mat4 uInv;
void main() { vec4 a = uInv * vec4(vQ, .005, 1); vec3 d = normalize(a.xyz / a.w - uCam); o = vec4(min(sky(d, 0.), vec3(60.)), 0); }`;
