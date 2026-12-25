// Light, fog and sky colours by sun elevation, for life/light/daylight.ts: high sun is high's look() (stage.ts) unchanged,
// a low sun turns warm, and below the horizon a dim cool moon and navy sky take over through civil twilight.
import * as THREE from "three";
import { daylight } from "../clock.ts";

type Key = "sun" | "sky" | "ground" | "fog" | "top";
const set = (o: Record<Key, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, new THREE.Color(v)])) as Record<Key, THREE.Color>;
/** stage.ts on high: sun, hemi sky and ground, fog (HAZE), and the cloudy sky's zenith (sky.ts cloudySky). */
export const DAY = set({ sun: 0xfff1dc, sky: 0xe3eefa, ground: 0x8f8a80, fog: 0xeef1f4, top: 0xa3c4e6 });
const GOLD = set({ sun: 0xffa463, sky: 0xf1dccb, ground: 0x9a8573, fog: 0xf0cfae, top: 0x93b0d6 });
/** sun: the moon's colour. */
const NIGHT = set({ sun: 0x9fb6e6, sky: 0x6878a8, ground: 0x30323c, fog: 0x1b2438, top: 0x070b19 });
/** Where the night's light comes from: high in the south-east, so its shadows stay short. A moon that is up turns it to its own
 *  bearing, as high (../nightsky/stars.ts): the ground gets the same light on every night. */
export const MOON = new THREE.Vector3(0.35, 0.8, 0.45).normalize();

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** 0..1, how golden: full with the sun a few degrees either side of the horizon, none by 20 degrees up or 6 under. */
export const golden = (e: number) => clamp((20 - e) / 16) * clamp((e + 6) / 6);

/** Lights, fog (the sky's horizon) and sky zenith for sun elevation e (degrees). */
export function palette(e: number) {
  const day = daylight(e), gold = golden(e);
  const mix = (k: Key) => DAY[k].clone().lerp(GOLD[k], gold).lerp(NIGHT[k], 1 - day);
  const up = e > 0;
  return {
    day, gold, up,
    /** The sun (up) or else the moon: 3.3 (look()) from 30 degrees, fading to 0 at the horizon, then the moon rising to 0.5 by -6. */
    sun: up ? DAY.sun.clone().lerp(GOLD.sun, gold) : NIGHT.sun.clone(),
    sunI: up ? 3.3 * (1 - (1 - clamp(Math.sin(e * Math.PI / 180) / 0.5)) ** 2) : 0.5 * clamp(-e / 6),
    sky: mix("sky"), ground: mix("ground"), hemiI: 1.1 * (0.75 + 0.25 * day), // night stays a readable dusk (palette.test.ts)
    fog: mix("fog"), top: mix("top"),
    /** scene.environmentIntensity: 0.4 by day (stage.ts); the environment is the day sky, so dim it at night. */
    env: 0.4 * (0.12 + 0.88 * day),
  };
}
