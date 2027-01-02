// Downtown on the sky dome's horizon (skyDome.ts; the Rockies are data/horizon.png from scripts/fetch_horizon.py): its towers
// and the Calgary Tower ~6 km south-east at their true apparent size (about 1 degree), painted once into a strip finer than the
// sky canvas, which has ~6 texels a degree. The strip holds what the shader needs to colour them by the time of day, not
// colours, as horizon.png does: r: tone (shaded 0 .. lit 1), g: altitude for the snow line (0 here), b: distance haze, a: coverage.
// Towers are placed from public maps by eye (bearings to ~1 degree), not surveyed. No three.js.
import { latLonToWorld } from "../../campus/model.ts";

/** The strip: bearings b0..b1 (clockwise from north) across, elevations e0..e1 degrees up, w x h texels. */
export const STRIP = { b0: 110, b1: 150, e0: -1, e1: 3, w: 2048, h: 128 };
const EYE = 1110, R = 6371e3, DOWNTOWN = 1045; // m above sea level: campus, the earth, downtown's ground
const DEG = 180 / Math.PI;

/** Degrees above level of a point alt m high, km away: earth curve less refraction (k = 0.13). */
export const apparent = (alt: number, km: number) => Math.atan((alt - EYE - (0.87 * (km * 1e3) ** 2) / (2 * R)) / (km * 1e3)) * DEG;

/** Bearing (degrees clockwise from north) and km to a lat, lon. */
export function sight(lat: number, lon: number) {
  const [x, z] = latLonToWorld(lat, lon);
  return { b: (Math.atan2(x, -z) * DEG + 360) % 360, km: Math.hypot(x, z) / 1e3 };
}

// downtown's tallest, [lat, lon, m tall, m wide]: Brookfield Place, The Bow, Telus Sky, Suncor Energy Centre, Eighth Avenue Place,
// Bankers Hall, Centennial Place, Jamieson Place, Stephen Avenue Place, Fifth Avenue Place, Bow Valley Square, Western Canadian Place
const TOWERS: number[][] = [
  [51.0482, -114.0668, 247, 50], [51.0479, -114.0620, 236, 60], [51.0464, -114.0638, 222, 35], [51.0478, -114.0650, 215, 45],
  [51.0464, -114.0745, 212, 45], [51.0460, -114.0698, 197, 40], [51.0460, -114.0713, 197, 40], [51.0490, -114.0722, 179, 45],
  [51.0500, -114.0705, 200, 40], [51.0463, -114.0721, 172, 35], [51.0489, -114.0702, 152, 40], [51.0485, -114.0745, 150, 40],
  [51.0476, -114.0740, 155, 40],
];
const TOWER = sight(51.0444, -114.0631); // the Calgary Tower, 191 m

/** Seeded 0..1 random (an LCG), so every load paints the same horizon. */
function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
/** 1 while this strip stands for downtown, 0 while the real one is drawn (map/ground/city/surroundings.ts): both would show it twice. */
export const painted = { value: 1 };
/** The strip's texels, RGBA bytes, row 0 at e0: downtown. */
export function paintHorizon() {
  const { b0, b1, e0, e1, w, h } = STRIP;
  const px = new Float32Array(w * h * 4); // premultiplied while painting
  const bx = (b: number) => ((b - b0) / (b1 - b0)) * w, ey = (e: number) => ((e - e0) / (e1 - e0)) * h;
  const over = (i: number, cov: number, r: number, g: number, b: number) => {
    const k = 1 - cov;
    px[i] = r * cov + px[i] * k;
    px[i + 1] = g * cov + px[i + 1] * k;
    px[i + 2] = b * cov + px[i + 2] * k;
    px[i + 3] = cov + px[i + 3] * k;
  };

  /** A box from bearing bl to br and elevation lo to hi, its edges antialiased. */
  const box = (bl: number, br: number, lo: number, hi: number, tone: number, haze: number) => {
    const xl = bx(bl), xr = bx(br), yl = ey(lo), yh = ey(hi);
    for (let x = Math.max(0, Math.floor(xl)); x < Math.min(w, Math.ceil(xr)); x++) {
      const cx = Math.min(x + 1, xr) - Math.max(x, xl);
      for (let y = Math.max(0, Math.floor(yl)); y < Math.min(h, Math.ceil(yh)); y++)
        over((y * w + x) * 4, cx * (Math.min(y + 1, yh) - Math.max(y, yl)), tone, 0, haze);
    }
  };
  /** A building of m tall and wide at bearing b, km away, its left face lit and its right in shade. */
  const building = (b: number, km: number, tall: number, wide: number, tone: number, haze: number) => {
    const half = (wide / (km * 1e3)) * DEG / 2, lo = apparent(DOWNTOWN, km), hi = apparent(DOWNTOWN + tall, km);
    box(b - half, b + 0.2 * half, lo, hi, tone, haze);
    box(b + 0.2 * half, b + half, lo, hi, tone * 0.7, haze);
  };

  // downtown: lesser towers (seeded, Beltline to East Village) behind the tall ones, farthest first
  const r = rng(11), city: number[][] = [];
  for (let i = 0; i < 40; i++) city.push([117 + 30 * r(), 4.6 + 2.4 * r(), 40 + 100 * r() ** 2, 25 + 30 * r(), 0.35 + 0.35 * r()]);
  for (const [lat, lon, tall, wide] of TOWERS) {
    const s = sight(lat, lon);
    city.push([s.b, s.km, tall, wide, 0.4 + 0.3 * r()]);
  }
  city.sort((a, c) => c[1] - a[1]);
  for (const [b, km, tall, wide, tone] of city) building(b, km, tall, wide, tone, 0.22);
  // the Calgary Tower over the rest (in front of Western Canadian Place from here), half as wide again so it reads: tapering shaft, pod, torch
  const m = (metres: number) => (metres / (TOWER.km * 1e3)) * DEG * 0.75, at = (metres: number) => apparent(DOWNTOWN + metres, TOWER.km);
  for (let k = 0; k < 4; k++) box(TOWER.b - m(16 - k * 1.5), TOWER.b + m(16 - k * 1.5), at(k * 40), at(k * 40 + 40), 0.95, 0.2);
  box(TOWER.b - m(32), TOWER.b + m(32), at(156), at(161), 0.8, 0.2);
  box(TOWER.b - m(36), TOWER.b + m(36), at(161), at(177), 1, 0.2);
  box(TOWER.b - m(12), TOWER.b + m(12), at(176), at(191), 0.55, 0.2);

  const out = new Uint8Array(w * h * 4);
  for (let i = 0; i < out.length; i += 4) {
    const a = px[i + 3];
    if (a <= 0) continue;
    for (let c = 0; c < 3; c++) out[i + c] = Math.round((px[i + c] / a) * 255);
    out[i + 3] = Math.round(a * 255);
  }
  return out;
}
