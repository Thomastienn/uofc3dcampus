// The weather on campus now, from Open-Meteo (free, no key, CC BY 4.0): model data for the campus point, not a sensor there.
// Cached 15 minutes in localStorage; ?weather= sets it by hand. No three.js; hooks.ts holds the live value for the scene and routes.
import { LAT, LON } from "./clock.ts";

/** Open-Meteo's answer, kept whole: `current` and `hourly` (unix seconds in `time`) with their units. */
export type OpenMeteo = { current: Record<string, number>; hourly: Record<string, (number | null)[]> } & Record<string, unknown>;

export interface Weather {
  raw: OpenMeteo | null;
  /** Air temperature and how cold it feels (EC wind chill), °C; wind at 10 m, km/h. */
  temp: number; feels: number; wind: number;
  /** What is coming down now, if anything. */
  falling: "snow" | "rain" | null;
  /** Snow fallen in the last 24 h, cm; snow on the ground, m (null: the model gave none). */
  snow24: number; depth: number | null;
  /** Sky covered by cloud, 0..1. */
  cloud: number;
  /** Set by ?weather=: holds on a pinned clock too. */
  forced?: boolean;
}

/** How cold it feels, °C: ECCC wind chill. Only at 0 °C or below with wind of 5 km/h or more, as ECCC forecasts it; else the air. */
export const windChill = (t: number, v: number) =>
  t > 0 || v < 5 ? t : 13.12 + 0.6215 * t - 11.37 * v ** 0.16 + 0.3965 * t * v ** 0.16;

/** A Weather from Open-Meteo's JSON, or null when it lacks the current temperature or wind. */
export function parse(json: unknown): Weather | null {
  const raw = json as OpenMeteo, c = raw?.current, h = raw?.hourly ?? {};
  const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  if (!c || !Number.isFinite(c.temperature_2m) || !Number.isFinite(c.wind_speed_10m)) return null;
  const now = n(c.time), times = h.time ?? [];
  let snow24 = 0, depth: number | null = null;
  times.forEach((t, i) => {
    if (t === null || t > now) return;
    if (t > now - 24 * 3600) snow24 += n(h.snowfall?.[i]);
    const d = h.snow_depth?.[i];
    if (typeof d === "number") depth = d; // the latest hour up to now
  });
  const falling = n(c.snowfall) > 0 ? "snow" : n(c.rain) + n(c.showers) > 0 ? "rain" : null;
  return { raw, temp: c.temperature_2m, wind: c.wind_speed_10m, feels: windChill(c.temperature_2m, c.wind_speed_10m),
    falling, snow24, depth, cloud: Math.min(1, n(c.cloud_cover) / 100) };
}

/** ?weather=-30,snow: feels -30 °C (no wind), plus `snow` (falling, 5 cm new, 20 cm down) or `rain`; ground bare unless snow. Null without it. */
export function override(search: string): Weather | null {
  const v = new URLSearchParams(search).get("weather");
  if (v === null) return null;
  const parts = v.split(","), t = parts.map(Number).find(Number.isFinite) ?? 10, snow = parts.includes("snow");
  return { raw: null, temp: t, feels: t, wind: 0, falling: snow ? "snow" : parts.includes("rain") ? "rain" : null,
    snow24: snow ? 5 : 0, depth: snow ? 0.2 : 0, cloud: snow || parts.includes("rain") ? 0.9 : 0.25, forced: true };
}

/** How much of the ground snow covers, 0..1: full from 5 cm, half near 1 cm (ECCC's "snow on the ground"). Null: no depth given. */
export const cover = (w: Weather) => (w.depth === null ? null : Math.min(1, Math.sqrt(Math.max(0, w.depth) / 0.05)));

const API = "https://api.open-meteo.com/v1/forecast?" + new URLSearchParams({
  latitude: String(LAT), longitude: String(LON), past_hours: "24", forecast_hours: "6", timeformat: "unixtime",
  current: "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,showers,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day",
  hourly: "snowfall,snow_depth,precipitation_probability",
});
export const WEATHER_KEY = "campusfinder.weather", FRESH = 15 * 60e3, STALE = 3 * 3600e3;

/** The weather now: the cache while fresh, else a fetch; a failed fetch falls back on a cache under STALE old, then null. */
export async function loadWeather(store: Pick<Storage, "getItem" | "setItem">, now = Date.now()): Promise<Weather | null> {
  let cached: { at: number; json: unknown } | null = null;
  try {
    cached = JSON.parse(store.getItem(WEATHER_KEY) ?? "null");
  } catch {}
  if (cached && now - cached.at < FRESH) return parse(cached.json);
  try {
    const r = await fetch(API, { signal: AbortSignal.timeout(10e3) });
    const json = r.ok ? await r.json() : null, w = parse(json);
    if (w) {
      try {
        store.setItem(WEATHER_KEY, JSON.stringify({ at: now, json }));
      } catch {} // storage blocked: fetched again next time
      return w;
    }
  } catch {} // offline or blocked: the cache, else the calendar
  return cached && now - cached.at < STALE ? parse(cached.json) : null;
}
