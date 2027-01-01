// Real clouds for every sky the app draws: the shapes of a photographed sky (data/clouds/, scripts/fetch_clouds.py), as many as the
// weather has, in the sky's own colours. The dome (life/light/skyDome.ts) draws them and the stars hide behind them; anything
// else that mirrors the sky can too: give its shader `cloudU` and CLOUD_GLSL, and lay cfClouds(direction) over its own blue.
import * as THREE from "three";
import { sunAt } from "../life/clock.ts";
import { liveWeather, lookDate, onClock } from "../life/hooks.ts";
import type { Weather } from "../life/weather.ts";
import type { Stage } from "../stage.ts";

const none = new THREE.DataTexture(new Uint8Array(4), 1, 1);
none.needsUpdate = true;
/** cfCloudMap: the photo, empty till it is in and on Very low; cfCloudTurn: turns it round the horizon so its lit sides face the sun;
 *  cfCloudMix: how much of the photo's clouds, of as many again between them, of a closed grey sheet, and how dark all are. */
export const cloudU = { cfCloudMap: { value: none as THREE.Texture }, cfCloudTurn: { value: 0 }, cfCloudMix: { value: new THREE.Vector4(1, 0, 0, 0) } };

const step = THREE.MathUtils.smoothstep;
/** Without weather (a picked date): a fair day. */
const FAIR = 0.25;
/** WMO codes from here up: thunderstorms. */
const THUNDER = 95;
/** cfCloudMix for the weather: the photo as it is from a fifth of the sky covered to a third, thinner under it, closed at nine tenths. */
export function cloudMix(w: Pick<Weather, "cloud" | "falling" | "raw"> | null): [number, number, number, number] {
  const c = w?.cloud ?? FAIR, thunder = (w?.raw?.current.weather_code ?? 0) >= THUNDER;
  return [step(c, 0.03, 0.2), step(c, 0.35, 0.7), step(c, 0.7, 0.92), thunder ? 0.6 : w?.falling === "rain" ? 0.35 : w?.falling === "snow" ? 0.05 : 0.12 * step(c, 0.7, 1)];
}

export const CLOUD_GLSL = /* glsl */ `
uniform sampler2D cfCloudMap; // r: brightness times cover, g: cover
uniform float cfCloudTurn;
uniform vec4 cfCloudMix;
/** Clouds toward d (a unit vector): their colour under a white sun times their cover, and the cover: sky * (1.0 - a) + rgb. */
vec4 cfClouds(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)) * 0.63662;
  // u: clockwise from north. v: the photo's rows, drawn down a little, as a level view shows only the lowest of them
  vec2 uv = vec2(atan(d.x, -d.z) * 0.159155 + cfCloudTurn, pow(e * (1.3 - 0.3 * e), 0.66667));
  float where = textureLod(cfCloudMap, vec2(uv.x + 0.31, 0.5 * uv.y + 0.3), 6.0).g;
  vec2 m = textureLod(cfCloudMap, uv, 0.0).rg * smoothstep(where - 0.12, where + 0.12, 1.24 * cfCloudMix.x - 0.12);
  if (cfCloudMix.y > 0.0) m += cfCloudMix.y * (1.0 - m.g) * textureLod(cfCloudMap, vec2(0.18 - uv.x, uv.y), 0.0).rg; // the photo mirrored: no cloud shows twice in one view
  m *= max(m.g - 0.04, 0.0) / max(0.96 * m.g, 1e-3); // the file's own noise
  if (cfCloudMix.z > 0.0) {
    // the sheet: a ceiling overhead with soft folds, from the undersides of the photo's highest clouds. Round the horizon, as the photo lies, they were curtains
    vec2 q = d.xz / (max(d.y, 0.0) + 0.14);
    vec2 a = textureLod(cfCloudMap, vec2(0.045 * q.x, 0.62 + 0.22 * sin(0.42 * q.y + 0.5 * q.x)), 3.5).rg, b = textureLod(cfCloudMap, vec2(0.3 - 0.02 * q.y, 0.6 + 0.25 * sin(0.19 * q.x - 0.1 * q.y)), 4.5).rg;
    float grey = mix(0.75, 0.42 + 0.2 * a.r + 0.18 * b.r, smoothstep(0.0, 0.3, d.y)); // paler low down
    m = mix(m, vec2(mix(grey, m.r + (1.0 - m.g) * grey, 0.12), 1.0), cfCloudMix.z * smoothstep(-0.02, 0.05, d.y));
  }
  m *= mix(smoothstep(-0.12, 0.22, d.y), 1.0, cfCloudMix.z); // far ones, low down, hazed
  m.r = mix(0.95 * m.g, m.r, max(mix(0.6, 1.0, smoothstep(0.1, 0.8, m.g)), cfCloudMix.z)); // a thin edge lets the sun through: bright, not a dark fringe on the blue
  float lit = m.r / max(m.g, 1e-3);
  return vec4(mix(vec3(0.86, 0.94, 1.08), vec3(1.0), smoothstep(0.4, 0.9, lit)) * m.r * (1.0 - cfCloudMix.w), m.g);
}`;

/** Keeps cloudU: the photo for the level, the weather's cover, and the sun's bearing with a slow drift where the scene moves. after: what loads first. */
export function skyClouds(st: Stage, after: Promise<unknown>) {
  let shown = "";
  const { cfCloudMap: map, cfCloudMix: mix, cfCloudTurn: turn } = cloudU;
  const level = () => {
    const g = st.graphics(), url = !g.sky ? "" : g.lighting ? "/clouds/high.webp" : "/clouds/medium.webp";
    if (url === shown) return;
    shown = url;
    if (!url) return void (map.value !== none && map.value.dispose(), (map.value = none));
    void after.then(() => shown === url && new THREE.TextureLoader().load(url, (t) => {
      if (shown !== url) return;
      t.format = THREE.RGFormat; // half the memory: b only repeats r
      t.wrapS = THREE.RepeatWrapping;
      if (map.value !== none) map.value.dispose();
      map.value = t;
      st.redraw();
    }, undefined, () => (shown = ""))); // offline: asked again on the next level change
  };
  const weather = () => (mix.value.set(...cloudMix(liveWeather())), st.redraw());
  level();
  weather();
  st.onLevel(level);
  onClock(weather);
  st.animate((t) => {
    const s = sunAt(lookDate());
    turn.value = 0.5 - Math.atan2(s.x, -s.z) / (2 * Math.PI) + 0.07 * Math.sin(t * 6e-4); // 25 degrees off the sun at most, in 40 minutes
  });
}
