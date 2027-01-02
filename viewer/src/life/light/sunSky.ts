// The sun's and the sky's light on High for a sun of any height, as a camera would expose it (grade.ts lights the map with it). Pure, for sunSky.test.ts.
import { bright, CLEAR, greyed } from "./overcast.ts";

/** The city's sun irradiance and mean sky radiance on the summer morning it was baked for. */
const SUN = [4.6, 4.14, 3.496], SKY = [0.466, 0.645, 0.982];
/** Share of the sky the ground sees between buildings and trees (the city has it baked). */
const OPEN = 0.76;

/** Light on open ground on a summer noon, and the most the exposure opens for less. */
const NOON = 4, EV_MAX = 1.6;
/** How much a camera closes for a scene white with snow: else sun and shade on it are the same white. Half as much under cloud, with no such shade. */
const SNOW = 0.4;

/** How much more of the sun a camera shows than the city's bake: what it lights must stand out from the shade, or a clear day looks grey.
 *  All of it from a mid-morning sun; less by a high one, which pale paving takes flat on, and on snow; none on the evening, which is gold already. */
const KEY = 0.65;
/** Shade under a clear high sun: the sky gives open ground a fifth of the sun's light, not the third the bake has, and a camera set for the sun
 *  shows that shade dark (the city's aerial of campus, September 2026: shade at L* 5, lawns at 41). */
const FILL = 0.76, STOP = 0.86;
const rise = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** What `cool` adds to the sky's light: under a low sun only the sunlit side goes gold, the shade is lit by the blue overhead. */
const COOL = [-0.2, -0.02, 0.3];

/** Gold sun and blue sky add up to pink on anything grey. Measured daylight does not: its colours lie on the CIE daylight locus, this much
 *  greener under a low sun. */
const PINK = 0.12;

/** Irradiance from the sun (elevation e degrees, its light falling at height y) and from the sky, for the city's shares of that morning (ultra/light.ts)
 *  under the clouds `o`, the shade cooler by `cool` (0..1), over ground under `snow` (0..1). ev: the exposure in both; low: 0..1, how low the sun is. */
export function sunSky(l: { sunE: number[]; skyE: number[] }, e: number, y: number, o = CLEAR, cool = 0, snow = 0) {
  const low = Math.min(1, Math.max(0, (18 - e) / 8)), green = 1 + PINK * low * Math.min(1, Math.max(0, (e + 6) / 6)); // fades out by night: the moon keeps its colour
  const warm = [1.12 + 2.03 * low, (1.05 + 1.65 * low) * green, 0.94 + 0.3 * low]; // the sun a camera exposes for: strong, and gold when low
  const clear = SUN.map((v, i) => v * l.sunE[i] * warm[i]), blue = SKY.map((v, i) => v * l.skyE[i] * Math.PI * OPEN * (1 + 0.45 * low) * (1 + COOL[i] * cool) * (i === 1 ? green : 1));
  // a closed sky gives all the light the ground gets, sun's share and all; a trace of sun stays, so walls still have a lit side
  const sun0 = clear.map((v) => v * (1 - 0.93 * o.grey)), whole = bright(clear) * y + bright(blue), sky0 = greyed(blue, o, (o.light * whole) / bright(blue));
  // a camera opens up as the day darkens, half way: the evening stays an evening, and what stands in it can be seen. Not by night, which the lit windows need dark
  const open = Math.min(EV_MAX, Math.max(1, Math.sqrt(NOON / (bright(sun0) * y + bright(sky0))))), day = Math.min(1, Math.max(0, (e + 2) / 8)), ev = (1 + (open - 1) * day) * (1 - SNOW * snow * day * (1 - 0.5 * o.grey));
  const key = 1 + KEY * rise(8, 25, e) * (1 - 0.6 * rise(35, 58, e)) * (1 - 0.8 * snow) * (1 - o.grey);
  const noon = rise(30, 50, e) * (1 - o.grey) * (1 - 0.7 * snow), fill = 1 + (FILL - 1) * noon, stop = 1 + (STOP - 1) * noon;
  return { sunE: sun0.map((v) => v * ev * key * stop), skyE: sky0.map((v) => v * ev * fill * stop), ev, low };
}
