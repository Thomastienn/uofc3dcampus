// What the weather chip says ("−8° · Snow") and how hard snow or rain falls in the scene (nature/precip.ts). No three.js.
import type { Graphics } from "../quality.ts";
import type { Weather } from "./weather.ts";

/** WMO weather codes (Open-Meteo `weather_code`) by first code of each band. 0-1 read Sunny or Clear by `is_day`. */
const CODES: [number, string][] = [
  [2, "Partly cloudy"], [3, "Cloudy"], [45, "Fog"], [51, "Drizzle"], [56, "Freezing drizzle"], [61, "Rain"], [66, "Freezing rain"],
  [71, "Snow"], [80, "Showers"], [85, "Snow showers"], [95, "Thunderstorm"],
];

/** The chip's text, e.g. "−8° · Snow"; "" without live weather. ?weather= (no raw) says what falls, else the cloud. */
export function sayWeather(w: Weather | null): string {
  if (!w) return "";
  const c = w.raw?.current, code = c?.weather_code, t = Math.round(w.temp);
  const sky = typeof code === "number"
    ? code <= 1 ? (c?.is_day === 0 ? "Clear" : "Sunny") : CODES.filter(([k]) => code >= k).pop()![1]
    : w.falling === "snow" ? "Snow" : w.falling === "rain" ? "Rain" : w.cloud > 0.7 ? "Cloudy" : w.cloud > 0.3 ? "Partly cloudy" : "Clear";
  return `${t < 0 ? "−" : ""}${Math.abs(t)}° · ${sky}`;
}

/** How hard it falls, 0 (nothing) to 1: snow full at 4 cm/h, rain at 10 mm/h, on a square root so light still shows a little.
 *  Open-Meteo's current sums cover `interval` seconds (15 minutes). ?weather= has no amounts: moderate, 0.5. */
export function fallAmount(w: Weather | null): number {
  if (!w?.falling) return 0;
  const c = w.raw?.current;
  if (!c) return 0.5;
  const perHour = 3600 / (c.interval || 3600), n = (v: number | undefined) => (Number.isFinite(v) ? v! : 0);
  const rate = (w.falling === "snow" ? n(c.snowfall) / 4 : (n(c.rain) + n(c.showers)) / 10) * perHour;
  return Math.min(1, Math.max(0.1, Math.sqrt(rate)));
}

/** Flakes or drops drawn of max at amount k: high all, any other level that moves half; none where the scene holds still (frozen
 *  streaks look like a bug) or without scenery (very low). */
export const fallCount = (g: Graphics, k: number, max: number) =>
  g.motion && g.scenery ? Math.round(max * k * (g.detail === "high" ? 1 : 0.5)) : 0;
