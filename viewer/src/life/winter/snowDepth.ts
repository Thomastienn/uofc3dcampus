// Satellite-guided snow depth and wind-drift relief: keeps Esri aerial detail readable through thin frost/salted roads while
// sculpting heavy drifts on lawns and open ground. Pure TS mirrors match SNOW_DEPTH_GLSL 1:1 so tests verify every threshold.

type RGB = readonly [number, number, number];
type Vec3 = readonly [number, number, number];

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Snow receptivity (0.28..1.0) from raw linear satellite RGB: open lawns/yards hold heavy drifts (~1.0), bright roofs/pads and
 *  summer tree shadows hold a medium snow blanket (~0.62..0.68, avoiding black-green holes), and neutral asphalt roads/driveways
 *  stay thin (~0.32..0.38) so unmapped streets remain legible through salted dusting. */
export function snowHold([r, g, b]: RGB): number {
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const relG = (g - Math.max(r, b)) / (luma + 0.02);
  const open = smoothstep(0.03, 0.1, luma);
  const lawn = smoothstep(0.06, 0.2, relG);
  const road = (1 - smoothstep(0.02, 0.08, relG)) * smoothstep(0.035, 0.075, luma) * (1 - smoothstep(0.15, 0.25, luma));
  return mix(0.68, 1, lawn * open) * mix(0.68, 1, open) * mix(1, 0.48, road);
}

/** Continuous snow depth (0..1) from seasonal cover, raw satellite RGB, world normal wn (+z south, +y up) and wind drift (0..1). */
export function snowDepth(lifeSnow: number, sat: RGB, wn: Vec3, drift: number): number {
  if (lifeSnow <= 0) return 0;
  const hold = snowHold(sat);
  const steep = smoothstep(0.025, 0.18, 1 - wn[1]);
  const aspect = clamp(-wn[2] * 0.9, -0.18, 0.18);
  const depth = clamp(lifeSnow * hold * (0.6 + 0.74 * drift) + lifeSnow * (aspect - 0.36 * steep), 0, 1);
  // full cover hides the summer aerial: its shadows and drains through the snow read as dirt. Streets stay a little thinner
  return mix(depth, smoothstep(0.3, 0.6, hold) * 0.25 + 0.75, smoothstep(0.6, 1, lifeSnow));
}

/** Shade ground RGB with variable snow depth (0..1), satellite linear luma (emboss) and sun-aligned drift slope (-1..1).
 *  Positive slopeSun faces away from the sun (cool blue trough); negative faces the sun (bright sunlit crest). */
export function shadeSnow([r, g, b]: RGB, satLuma: number, depth: number, slopeSun: number): [number, number, number] {
  if (depth <= 0) return [r, g, b];
  const reliefW = smoothstep(0.25, 0.95, depth);
  const base: RGB = [0.86, 0.9, 0.97];
  const shade: RGB = [0.64, 0.74, 0.9];
  const crest: RGB = [0.96, 0.97, 1.0];
  const k = slopeSun > 0 ? slopeSun * 0.58 * reliefW : -slopeSun * 0.48 * reliefW;
  const tgt = slopeSun > 0 ? shade : crest;
  const emboss = clamp((satLuma - 0.14) * 0.75, -0.07, 0.06) * (1 - 0.45 * depth);
  const sr = clamp(mix(base[0], tgt[0], k) + emboss * 0.85, 0, 1);
  const sg = clamp(mix(base[1], tgt[1], k) + emboss * 0.92, 0, 1);
  const sb = clamp(mix(base[2], tgt[2], k) + emboss, 0, 1);

  const cover = smoothstep(0.04, 0.92, depth) * 0.94;
  const frost = smoothstep(0.05, 0.55, depth) * (1 - cover);
  const gl = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const fr = mix(r, gl * 0.88, frost * 0.7);
  const fg = mix(g, gl * 0.94, frost * 0.7);
  const fb = mix(b, gl * 1.05, frost * 0.7);
  return [mix(fr, sr, cover), mix(fg, sg, cover), mix(fb, sb, cover)];
}

export const SNOW_DEPTH_GLSL = `
uniform vec2 lifeSnowSun;
float lifeSnowHold(vec3 sat) {
  float luma = dot(sat, vec3(0.2126, 0.7152, 0.0722));
  float relG = (sat.g - max(sat.r, sat.b)) / (luma + 0.02);
  float open = smoothstep(0.03, 0.10, luma);
  float lawn = smoothstep(0.06, 0.20, relG);
  float road = (1.0 - smoothstep(0.02, 0.08, relG)) * smoothstep(0.035, 0.075, luma) * (1.0 - smoothstep(0.15, 0.25, luma));
  return mix(0.68, 1.0, lawn * open) * mix(0.68, 1.0, open) * mix(1.0, 0.48, road);
}
float lifeSnowDepth(float lifeSnow, vec3 sat, vec3 wn, float drift) {
  float hold = lifeSnowHold(sat);
  float steep = smoothstep(0.025, 0.18, 1.0 - wn.y);
  float aspect = clamp(-wn.z * 0.9, -0.18, 0.18);
  float depth = clamp(lifeSnow * hold * (0.60 + 0.74 * drift) + lifeSnow * (aspect - 0.36 * steep), 0.0, 1.0);
  return mix(depth, smoothstep(0.3, 0.6, hold) * 0.25 + 0.75, smoothstep(0.6, 1.0, lifeSnow));
}
// 2D simplex noise, -1..1, computed in the shader: no texture tile to repeat and no square lattice to line up into rows.
// After "webgl-noise" by Ian McEwan, Ashima Arts and Stefan Gustavson (MIT), https://github.com/stegu/webgl-noise
vec3 lifeMod289(vec3 x) { return x - floor(x / 289.0) * 289.0; }
vec2 lifeMod289(vec2 x) { return x - floor(x / 289.0) * 289.0; }
vec3 lifePermute(vec3 x) { return lifeMod289((x * 34.0 + 1.0) * x); }
float lifeSimplex(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = x0.x > x0.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = lifeMod289(i);
  vec3 p = lifePermute(lifePermute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 a0 = x - floor(x + 0.5);
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g = vec3(a0.x * x0.x + h.x * x0.y, a0.yz * x12.xz + h.yz * x12.yw);
  return 130.0 * dot(m, g);
}
// Drifted lawn snow as aerial photos show it: low, soft lumps with no single wavelength (4-octave fbm, only mildly
// wind-stretched), calmer in some stretches. The height reads straight as shade, as in symbios-texture's snow.rs:
// lighter crests, bluer hollows. Shading the slope toward the sun drew the crests out as waves instead.
float lifeSnowDrift(vec2 p, out float slopeSun) {
  mat2 rot = mat2(0.92, -0.39, 0.39, 0.92);
  vec2 wp = rot * p;
  float wide = 0.5 + 0.5 * lifeSimplex(wp / 180.0 + 7.1);
  float calm = lifeSimplex(p / 67.0 - 4.3);
  mat2 oct = mat2(0.8, -0.6, 0.6, 0.8) * 2.03;
  vec2 q = vec2(wp.x / 16.0, wp.y / 11.0 + 0.5 * calm);
  float h = 0.5 * lifeSimplex(q);
  q = oct * q + 5.3;
  h += 0.25 * lifeSimplex(q);
  q = oct * q + 1.9;
  h += 0.125 * lifeSimplex(q);
  q = oct * q + 7.7;
  // the ~2 m octave fades out before it can alias into shimmer
  h += 0.08 * lifeSimplex(q) * (1.0 - smoothstep(0.15, 0.6, fwidth(p.x)));
  slopeSun = clamp(-h * 1.7 * (0.4 + 0.6 * smoothstep(-0.4, 0.7, calm)), -1.0, 1.0);
  return clamp(0.45 * wide + 0.40 * (0.5 + 0.5 * h) + 0.15 * (0.5 + 0.5 * calm), 0.0, 1.0);
}
vec3 lifeSnowTint(float depth, float satLuma, float slopeSun, float hasSat) {
  float reliefW = smoothstep(0.25, 0.95, depth);
  vec3 base = vec3(0.86, 0.90, 0.97);
  vec3 shade = vec3(0.64, 0.74, 0.90);
  vec3 crest = vec3(0.96, 0.97, 1.00);
  vec3 snowCol = slopeSun > 0.0
    ? mix(base, shade, slopeSun * 0.58 * reliefW)
    : mix(base, crest, -slopeSun * 0.48 * reliefW);
  float emboss = hasSat * clamp((satLuma - 0.14) * 0.75, -0.07, 0.06) * (1.0 - 0.45 * depth);
  return clamp(snowCol + vec3(emboss * 0.85, emboss * 0.92, emboss), 0.0, 1.0);
}
vec3 lifeShadeSnow(vec3 ground, float satLuma, float depth, float slopeSun) {
  vec3 snowCol = lifeSnowTint(depth, satLuma, slopeSun, 1.0);
  float cover = smoothstep(0.04, 0.92, depth) * 0.94;
  float frost = smoothstep(0.05, 0.55, depth) * (1.0 - cover);
  float gl = dot(ground, vec3(0.2126, 0.7152, 0.0722));
  vec3 frosted = mix(ground, vec3(gl * 0.88, gl * 0.94, gl * 1.05), frost * 0.70);
  return mix(frosted, snowCol, cover);
}`;
