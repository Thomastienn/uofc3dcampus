// GLSL shared by everything that is lit: sun shadows, baked light volumes, sky, reflections, haze.
import { LAMPLIGHT, ROOMS } from "./night.glsl.js";

export const HEAD = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DShadow; precision highp sampler2DArray;
#define PI 3.14159265
uniform vec3 uCam; uniform float uFrame;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float hash13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 hash33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float lum(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return vnoise(p) * .53 + vnoise(p * 2.1) * .27 + vnoise(p * 4.3) * .13 + vnoise(p * 8.7) * .07; }
`;

export const LIGHT = /* glsl */ `
uniform vec3 SUN, SUNE, SKYE; // direction to the sun, its irradiance, mean sky radiance
// time and season (city.js dress), neutral on the summer morning the light was baked for
uniform vec3 uGiK, uSkyH, uSkyTop, uGlow, uDisc; // bounced light, sky low and high: shares of the baked ones; glow round a low sun; where the sun itself stands
uniform vec4 uDay; // share of the picture's own sun glare, stars, lit windows, turn of the sky picture
uniform vec4 uCold; // snow, ice, dry grass, fallen leaves on the ground
uniform vec2 uNewSnow; // x: new snow on the paving
const vec3 SNOW = vec3(.78, .82, .89);
uniform sampler2DShadow tShA, tShB, tShC; uniform mat4 uShA, uShB, uShC; uniform vec3 uShR; // texel size in metres
uniform sampler3D tSkyI, tSkyO, tGiI, tGiO; uniform sampler2D tHI, tHO, tWI, tWO, tSky;
uniform vec4 uVI, uVO; // off, half, levels, gi scale

float ng() { return fract(ign(gl_FragCoord.xy) + uFrame * .61803399); }

float tapShadow(sampler2DShadow s, vec3 c, vec2 r) {
  float a = ng() * 6.2832, o = 0.;
  for (int i = 0; i < 6; i++) { float q = sqrt((float(i) + .5) / 6.), w = a + float(i) * 2.39996; o += texture(s, vec3(c.xy + vec2(cos(w), sin(w)) * q * r, c.z)); }
  return o / 6.;
}
float sunShadow(vec3 P, vec3 N, float soft) {
  float g = sqrt(clamp(1. - pow(dot(N, SUN), 2.), 0., 1.));
  vec3 c = (uShC * vec4(P + N * uShR.z * 1.6 * g + SUN * uShR.z, 1)).xyz;
  if (all(lessThan(abs(c.xyz - .5), vec3(.49)))) return tapShadow(tShC, c, soft * .22 * vec2(length(vec3(uShC[0][0], uShC[1][0], uShC[2][0])), length(vec3(uShC[0][1], uShC[1][1], uShC[2][1]))));
  c = (uShA * vec4(P + N * uShR.x * 1.6 * g + SUN * uShR.x * 1.2, 1)).xyz;
  if (all(lessThan(abs(c.xyz - .5), vec3(.495)))) return tapShadow(tShA, c, soft * .30 * vec2(length(vec3(uShA[0][0], uShA[1][0], uShA[2][0])), length(vec3(uShA[0][1], uShA[1][1], uShA[2][1]))));
  c = (uShB * vec4(P + N * uShR.y * 1.6 * g + SUN * uShR.y * 1.5, 1)).xyz;
  if (all(lessThan(abs(c.xyz - .5), vec3(.499)))) return tapShadow(tShB, c, soft * 1.1 * vec2(length(vec3(uShB[0][0], uShB[1][0], uShB[2][0])), length(vec3(uShB[0][1], uShB[1][1], uShB[2][1]))));
  return 1.;
}

vec2 mapUv(vec2 p, float half_) { return vec2(p.x + half_, half_ - p.y) / (2. * half_); }
float inZone(vec2 p, float off, float w) { return smoothstep(off, off - w, max(abs(p.x), abs(p.y))); }
vec3 volUv(vec3 P, vec4 V, sampler2D h) {
  float z = max(P.z - texture(h, mapUv(P.xy, V.y)).r, .6);
  return vec3(mapUv(P.xy, V.x), (log((z - .6) / 1.6 + 1.) / .33 + .5) / V.z);
}
/** Light from the sky and from everything lit by sun and sky; returns irradiance / PI. sunv = baked sun visibility. */
vec3 ambient(vec3 P, vec3 N, out float sunv, out float open_) {
  vec3 p = P + N * 2.2; float wo = inZone(p.xy, uVO.x, 300.), wi = inZone(p.xy, uVI.x, 60.);
  vec4 s = vec4(.5, 0, 0, .25), g = vec4(.035, .045, .034, 1);
  if (wo > 0. && wi < 1.) { vec3 u = volUv(p, uVO, tHO); vec4 a = texture(tSkyO, u), b = texture(tGiO, u); s = mix(s, vec4(a.x / 1.2, (a.yzw - .5) / 1.6), wo); g = mix(g, vec4(b.rgb * b.rgb * uVO.w, b.a), wo); }
  if (wi > 0.) { vec3 u = volUv(p, uVI, tHI); vec4 a = texture(tSkyI, u), b = texture(tGiI, u); s = mix(s, vec4(a.x / 1.2, (a.yzw - .5) / 1.6), wi); g = mix(g, vec4(b.rgb * b.rgb * uVI.w, b.a), wi); }
  sunv = g.a; open_ = clamp(s.x * 2., 0., 1.);
  return SKYE * max(s.x + 2. * dot(s.yzw, N), .02) + g.rgb * uGiK * (1.1 - .55 * N.z);
}

vec3 sky(vec3 d, float lod) {
  vec3 c = textureLod(tSky, vec2(.5 + (atan(d.x, d.y) + uDay.w) / (2. * PI), min(acos(clamp(d.z, -1., 1.)) / PI * 4096. / 2112., .998)), lod).rgb;
  float cloud = smoothstep(.45, .85, c.r / max(c.b, 1e-3));
  c = mix(min(c, vec3(1.3)), c, uDay.x) * mix(uSkyH, uSkyTop, smoothstep(0., .31, d.z));
  if (uDay.x < 1.) {
    float to = max(dot(normalize(d.xy + 1e-6), normalize(uDisc.xy + 1e-6)), 0.), at = max(dot(d, uDisc), 0.);
    c += uGlow * (pow(to, 4.) * exp(-max(d.z, 0.) * 9.) * .8 + cloud * (.2 + .8 * to * to) * .5 + pow(at, 900.) * 3. + (lod < 1. ? smoothstep(.99994, .99997, at) * 40. : 0.)) * (1. - uDay.x);
  }
  if (uDay.y > 0. && lod < 1.) { vec3 p = d * 300., q = floor(p); c += uDay.y * step(.9975, hash13(q)) * smoothstep(.3, .05, length(p - q - .5)) * (.35 + .65 * hash13(q + 17.)) * (1. - cloud) * smoothstep(.08, .3, d.z) * vec3(.85, .9, 1.) * .5; }
  return c;
}
vec3 haze(vec3 c, float d) { return mix(c, vec3(.40, .56, .80) * .8 * uSkyH, (1. - exp(-d / 75000.)) * .93); }

/** Share of a surface at P under snow: up = how far it faces the sky, hold = how well snow stays (plowed roads: little). */
float snowAt(vec3 P, float up, float hold) {
  float a = uCold.x * hold; if (a <= 0. || up < .6) return 0.;
  a = clamp(a + .5 * (vnoise(vec3(P.xy / 160., 1.)) - .5) * min(1., a * 4.) * min(1., 4. - 4. * uCold.x), 0., 1.); if (a > .95) return smoothstep(.6, .85, up);
  float q = mix(.82, .12, a); return smoothstep(.6, .85, up) * smoothstep(q - .05, q + .09, fbm(vec3(P.xy / 13., 2.)));
}
${ROOMS}${LAMPLIGHT}
/** Light from the rooms behind a window after dark. p: P in the building's frame, N out of it, V to the eye. */
vec3 lamplit(vec3 p, vec3 N, vec3 V, float seed) { return uDay.z <= 0. ? vec3(0) : uDay.z * .9 * rooms(p, N, -V, seed); }
uniform sampler2D tLamp; uniform mat4 uLampTo; // the app's lamp map, city metres to the app's
/** The street lamps' light on a surface at P. */
vec3 street(vec3 P, vec3 N) { return uDay.z <= 0. ? vec3(0) : uDay.z * lampAt(tLamp, (uLampTo * vec4(P, 1)).xyz, N.z); }

vec3 photo(vec2 p, vec2 dx, vec2 dy);

/** What a mirror direction sees: marches the 1 m lidar height field, then falls back to the sky. */
vec3 mirror(vec3 P, vec3 R, float lod, float open_) {
  float t = 1.5 + 1.5 * ng(), pt = 0.;
  if (max(abs(P.x), abs(P.y)) < 1950.)
  for (int i = 0; i < 56; i++) {
    vec3 p = P + R * t; vec2 h = textureLod(tHI, mapUv(p.xy, uVI.y), 0.).rg;
    if (p.z - h.r > 75. && R.z > 0.) break;
    if (p.z < h.r + h.g) {
      for (int k = 0; k < 4; k++) { float m = (pt + t) * .5; p = P + R * m; h = textureLod(tHI, mapUv(p.xy, uVI.y), 0.).rg; if (p.z < h.r + h.g) t = m; else pt = m; }
      vec3 alb; vec3 n;
      if (p.z > h.r + .8) {
        vec4 w = textureLod(tWI, mapUv(p.xy, uVI.y), 0.); alb = w.a > .5 ? vec3(.05, .085, .03) : w.rgb * w.rgb; n = normalize(vec3(-R.xy, .25));
        vec2 f = fract(vec2(dot(p.xy, normalize(vec2(-R.y, R.x))) / 2.9, (p.z - h.r) / 3.4)); if (w.a < .5 && f.y > .35 && f.y < .85 && f.x > .2) alb *= .35; // windows on reflected walls
      } else { alb = mix(photo(p.xy, vec2(t * .004, 0), vec2(0, t * .004)), SNOW, uCold.x * .7); n = vec3(0, 0, 1); }
      float sv, op; vec3 e = ambient(p, n, sv, op);
      return haze(alb * (e + SUNE / PI * sv * max(dot(n, SUN), 0.)), t);
    }
    pt = t; t += max(1., t * .075); if (t > 900.) break;
  }
  if (R.z < 0.) return mix(vec3(.16, .18, .16), vec3(.32, .45, .64), smoothstep(-.12, 0., R.z));
  return sky(R, lod) * mix(.55, 1., open_);
}

float ggx(vec3 N, vec3 V, vec3 L, float r) {
  vec3 H = normalize(V + L); float a = r * r, nh = max(dot(N, H), 0.), nl = max(dot(N, L), 0.), nv = max(dot(N, V), .02), d = nh * nh * (a * a - 1.) + 1.;
  float k = a * .5; return a * a / (PI * d * d) * nl * .25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k));
}
float fresnel(float f0, float c) { return f0 + (1. - f0) * pow(1. - c, 5.); }
`;

export const PHOTO = /* glsl */ `
uniform sampler2D tCore, tSharp, tMid, tFar;
vec3 photo(vec2 p, vec2 dx, vec2 dy) {
  float m = max(abs(p.x), abs(p.y)); vec3 c; vec2 f = vec2(1, -1);
  #define TIER(T, H) textureGrad(T, mapUv(p, H), dx * f / (2. * H), dy * f / (2. * H)).rgb
  if (m > 6690.) { vec2 q = p + vec2(35000., 0); c = textureGrad(tFar, mapUv(q, 60000.), dx * f / 120000., dy * f / 120000.).rgb; }
  else { c = vec3(0); float a = smoothstep(780., 799., m), b = smoothstep(1660., 1698., m);
    if (a < 1.) c += (1. - a) * TIER(tCore, 800.);
    if (a > 0. && b < 1.) c += a * (1. - b) * TIER(tSharp, 1700.);
    if (b > 0.) { vec3 k = TIER(tMid, 6700.); float e = smoothstep(6300., 6690., m); if (e > 0.) { vec2 q = p + vec2(35000., 0); k = mix(k, textureGrad(tFar, mapUv(q, 60000.), dx * f / 120000., dy * f / 120000.).rgb, e); } c += b * k; } }
  float l = lum(c); c = mix(c, 1.4 * l * vec3(.95, 1.05, .8), smoothstep(0., .4, (c.b - c.r) / max(c.b, 1e-3)) * (1. - smoothstep(.08, .2, l))); // the photo's own shade is lit by blue sky alone: ours must not turn it teal
  c = pow(max(c, 0.), vec3(.84)); return max(mix(vec3(lum(c)), c, 1.04), 0.) * .64; // same treatment as in the stills
}
`;
