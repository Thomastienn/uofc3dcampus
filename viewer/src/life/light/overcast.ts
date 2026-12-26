// How a closed sky changes the light (high only): the sun goes, a grey sky lights all sides alike, and the day is darker the heavier the weather.
// A partly cloudy day keeps its full sun: its clouds take light only where they pass (cloudShadows.ts).
import { MathUtils } from "three";
import type { Weather } from "../weather.ts";

/** grey: how much of the sun the clouds take, 0..1; light: what is left of a clear day's light on open ground. */
export interface Overcast { grey: number; light: number }
export const CLEAR: Overcast = { grey: 0, light: 1 };

/** WMO codes from here up: thunderstorms. */
const THUNDER = 95;
/** Less than a real one takes, as a map must stay easy to read. Falling snow is bright. */
const LIGHT = { cloud: 0.66, snow: 0.8, rain: 0.5, thunder: 0.38 };

/** The light under the weather w, by day as much of it as `day` (0..1): the night is dark enough. The sky's sheet closes over the same cover (lighting/clouds.ts). */
export function overcast(w: Pick<Weather, "cloud" | "falling" | "raw"> | null, day = 1): Overcast {
  const grey = MathUtils.smoothstep(w?.cloud ?? 0, 0.7, 0.92), heavy = (w?.raw?.current.weather_code ?? 0) >= THUNDER ? "thunder" : (w?.falling ?? "cloud");
  return { grey, light: 1 - grey * day * (1 - LIGHT[heavy]) };
}

/** Rec. 709 brightness of a linear colour. */
export const bright = ([r, g, b]: number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
/** c turned to a cloudy sky's cool grey, `light` as bright, by o.grey. */
export const greyed = (c: number[], o: Overcast, light = o.light) => c.map((v, i) => v + ([0.93, 1, 1.12][i] * bright(c) * light - v) * o.grey);
