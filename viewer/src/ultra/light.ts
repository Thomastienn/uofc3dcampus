// The app's time of day as the photo city's light: shares of the summer morning (sun 30 degrees up, azimuth 96) its light was baked for.
// The numbers are life/light/palette.ts's, so both worlds go gold, dark and blue together. Pure, for light.test.ts.
import * as THREE from "three";
import type { Light } from "../../../city/web/src/city.js";
import { DAY, palette } from "../life/light/palette.ts";

/** Where the sun stands in the city's sky picture. */
const PICTURE = THREE.MathUtils.degToRad(96);
/** life/light/daylight.ts's glow round a low sun. */
const GLOW = [1, 0.45, 0.15];
/** Share of the bounced light that comes from the sun; the rest is the sky's. */
const SUNLIT = 0.8;
/** Extra light from the sky under a low sun, so a sunset is as bright as High's: the city's shade is deeper. By eye (city/web/state_cmp.mjs). */
const DUSK = 0.8;

/** White balance over that light, as a camera sets it for a sunny day: the sky as measured is twice as blue as red, which turned shade
 *  teal; a cooler sun against it keeps sunlit grey neutral, and the brighter sky keeps grass in shade green. */
const SUN_WB = [0.945, 1, 1.087], SKY_WB = [1.46, 1.2, 1.0];

type V3 = { x: number; y: number; z: number };
const share = (a: THREE.Color, b: THREE.Color, k = 1) => [(a.r / b.r) * k, (a.g / b.g) * k, (a.b / b.b) * k];
/** App axes (y up, z south) to the city's (z up, y north). */
const toCity = ({ x, y, z }: V3) => [x, -z, y];

/** Light for the sun at `real` (unit vector, elevation e degrees) while shadows fall from `from`: the sun kept above a least height, or the moon. */
export function cityLight(real: V3, e: number, from: V3): Omit<Light, "uCold" | "uNewSnow" | "uLeaf" | "uPlain"> {
  const p = palette(e), sunE = share(p.sun, DAY.sun, p.sunI / 3.3).map((v, i) => v * SUN_WB[i]);
  const skyE = share(p.sky, DAY.sky, (p.hemiI / 1.1) * (1 + DUSK * p.gold)).map((v, i) => v * SKY_WB[i]);
  return {
    sun: toCity(from), sunE, skyE,
    uGiK: sunE.map((v, i) => v * SUNLIT + skyE[i] * (1 - SUNLIT)),
    uSkyH: share(p.fog, DAY.fog), uSkyTop: share(p.top, DAY.top),
    uGlow: GLOW.map((v) => v * p.gold),
    uDisc: toCity(real),
    uDay: [Math.min(1, Math.max(0, (e - 8) / 12)), 1 - p.day, 1 - p.day, PICTURE - Math.atan2(real.x, -real.z)],
  };
}
