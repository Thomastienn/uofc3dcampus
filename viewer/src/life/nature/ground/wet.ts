// Wet ground on High while it rains and for some hours after: darker, a film that takes the sky at low angles, soft shallow puddles in the
// low spots of asphalt and slabs, rings where drops fall in them. The sky is the one the panes mirror (light/windows/mirror.ts).
import type { Weather } from "../../weather.ts";
import { fallAmount } from "../../conditions.ts";
import { SCREEN_GLSL, screenU } from "../../../frame/screenSeen.ts";

/** Hours a soaked path takes to dry at t °C, about: a guess, as no source has it. */
const dry = (t: number) => 6 / (1 + Math.max(0, t) / 6);

/** How wet open paving is, 0..1: from the rain falling now, else from the last day's hours of it. Below 0 °C what is left is ice or gone. */
export function wetness(w: Weather | null): number {
  if (!w) return 0;
  if (w.falling === "rain") return Math.min(1, 0.7 + fallAmount(w));
  const h = w.raw?.hourly, now = w.raw?.current.time;
  if (!h?.time || now === undefined || w.temp <= 0) return 0;
  let wet = 0, at = 0;
  h.time.forEach((t, i) => {
    if (t === null || t >= now + 3600) return;
    // the hour's sum up to t, mm; of the hour now running the share that has passed, or a shower's ground was dry till the hour was out
    const c = h.temperature_2m?.[i] ?? w.temp, until = Math.min(t, now), rain = (h.rain?.[i] ?? 0) * (1 - (t - until) / 3600);
    wet = Math.min(1, Math.max(0, wet - (at ? (until - at) / 3600 : 0) / dry(c)) + 2 * rain);
    at = until;
  });
  return at ? Math.max(0, wet - (now - at) / 3600 / dry(w.temp)) : 0;
}

export const wetU = {
  lifeSoaked: { value: 0 },
  /** How hard drops fall into the puddles, 0..1, and the time they fall by, s. */
  lifeDrops: { value: 0 }, lifeDropT: { value: 0 },
  ...screenU,
};

export const WET_GLSL = `
uniform float lifeSoaked, lifeDrops, lifeDropT;
uniform samplerCube cfSkyCube;
uniform vec3 cfPaneSky;
${SCREEN_GLSL}
// the slope that rings of drops add at p
vec2 lifeRings(vec2 p) {
  vec2 t = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    vec2 q = (i == 0 ? p : mat2(0.8, 0.6, -0.6, 0.8) * p + 7.7) / 0.34, c = floor(q);
    float h = lifeTileHash(c + float(i) * 19.0), time = lifeDropT * (0.9 + 0.5 * h) + h * 17.0, n = floor(time), age = time - n;
    if (lifeTileHash(c + n * 3.7) > 0.25 + 0.75 * lifeDrops) continue;
    vec2 d = q - c - (0.3 + 0.4 * vec2(lifeTileHash(c + n + 5.0), lifeTileHash(c - n + 9.0)));
    float l = length(d), ring = (l - 0.3 * age) / 0.05;
    t += (i == 0 ? d : d * mat2(0.8, 0.6, -0.6, 0.8)) / max(l, 1e-3) * sin(2.0 * ring) * exp(-0.7 * ring * ring) * (1.0 - age) * smoothstep(0.02, 0.06, l);
  }
  return 0.11 * t;
}
// wets c, the ground at p (at in the world) seen along ray, t its slope; holds: how readily water stands there, 0..1; far: m from the eye, px: m a pixel.
// Returns the light it mirrors
vec3 lifeWetted(vec2 p, vec3 at, vec3 ray, float holds, float low, float far, float px, inout vec3 c, inout vec2 t) {
  // low spots of a few strides, their rims broken by smaller ones; they go first as it dries
  float dip = 0.62 * lifeN(mat2(0.96, 0.28, -0.28, 0.96) * p / 19.0).g + 0.38 * lifeN(mat2(0.6, -0.8, 0.8, 0.6) * p / 5.1).r + 0.1 * (lifeN(p / 0.9).g - 0.5) + low;
  float deep = smoothstep(0.0, 0.09, dip - mix(0.8, 0.53, lifeSoaked)) * holds * (1.0 - smoothstep(60.0, 160.0, far)), film = lifeSoaked * (1.0 - 0.35 * smoothstep(0.55, 0.35, dip) * (1.0 - lifeSoaked));
  // water in the pores: less light comes back, and more coloured
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(l), c, 1.0 + 0.25 * film), 0.0) * mix(1.0, 0.62 - 0.14 * holds, film) * (1.0 - 0.3 * deep);
  t *= (1.0 - 0.45 * film) * (1.0 - 0.96 * deep);
  if (deep > 0.02 && lifeDrops > 0.0 && far < 22.0) t += lifeRings(p) * deep * smoothstep(22.0, 9.0, far) * smoothstep(0.03, 0.012, px);
  vec3 n = normalize(vec3(-t.x, 1.0, -t.y)), r = reflect(ray, n);
  r.y = abs(r.y);
  float cosI = clamp(-dot(ray, n), 0.0, 1.0), back = 0.02 + 0.98 * pow(1.0 - cosI, 5.0);
  // over rough ground the film is broken: it mirrors less, and blurred
  vec3 sky = textureLod(cfSkyCube, r, mix(5.0, 1.5, deep)).rgb;
  sky *= 0.9 + 1.4 * sky * sky; // the screen's colours as light (mirror.ts cfSkyAt)
  sky = mix(vec3(dot(sky, vec3(0.2126, 0.7152, 0.0722))), sky, mix(0.35, 0.55, deep)); // grains turn every way: the film takes the whole sky, clouds and all
  // trees and houses stand before the lowest of it
  float line = 0.05 + 0.12 * lifeN(vec2(atan(r.x, r.z) * 0.6, 0.3)).g, soft = mix(0.09, 0.03, deep);
  sky = mix(vec3(0.075, 0.085, 0.07) * cfPaneSky, sky, smoothstep(line - soft, line + soft, r.y));
  float share = mix(0.75 * film * holds * (0.02 + 0.98 * pow(1.0 - cosI, 3.5)), 0.95 * back, deep); // grains facing the eye mirror more of what is steep
  if (share > 0.02) { // what stands there: lamps, cars, lit windows, trees
    vec2 lean = t * mix(0.25, 1.0, deep); // the grains' own turn is in the length of the streak
    vec3 m = reflect(ray, normalize(vec3(-lean.x, 1.0, -lean.y)));
    vec4 seen = cfScreenSeen(at, normalize(vec3(m.x, abs(m.y), m.z)), 1.0 - 0.9 * deep);
    sky = mix(sky, seen.rgb, seen.a);
  }
  c *= 1.0 - share;
  return share * sky;
}`;
