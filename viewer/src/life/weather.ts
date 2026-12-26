// The weather on campus now, from Open-Meteo (free, no key, CC BY 4.0): model data for the campus point, not a sensor there.
// Cached 15 minutes in localStorage; ?weather= sets it by hand. No three.js; hooks.ts holds the live value for the scene and routes.
import { LAT, LON } from "./clock.ts";

/** Open-Meteo's answer, kept whole: `current`, `hourly` (the last 24 h and next 6) and `daily` (the last 92 days, local
 *  midnights; absent in caches from before it was asked for), unix seconds in `time`, with their units. */
type Series = Record<string, (number | null)[]>;
export type OpenMeteo = { current: Record<string, number>; hourly: Series; daily?: Series } & Record<string, unknown>;

export interface Weather {
  raw: OpenMeteo | null;
  /** Air temperature and how cold it feels (EC wind chill), °C; wind at 10 m, km/h. */
  temp: number; feels: number; wind: number;
  /** What is coming down now, if anything. */
  falling: "snow" | "rain" | null;
  /** Snow fallen in the last 24 h, cm; snow on the ground, m, as `parse` carries it (null: the model gave none). */
  snow24: number; depth: number | null;
  /** Sky covered by cloud, 0..1. */
  cloud: number;
  /** Paths slippery now: 1 cm or more of new snow in 24 h, freezing rain, or a thaw in the last 24 h (above 0 °C with snow
   *  down or rain) frozen again (0 °C or below now). */
  icy: boolean;
  /** When snow first lay to stay this fall, unix ms: 2 cm or more (daily mean) 3 days running since Sep 1. Null: not yet, or no history. */
  lasting: number | null;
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
  let snow24 = 0, depth: number | null = null, thaw = false;
  times.forEach((t, i) => {
    if (t === null || t > now) return;
    const d = h.snow_depth?.[i];
    if (t > now - 24 * 3600) {
      snow24 += n(h.snowfall?.[i]);
      thaw ||= n(h.temperature_2m?.[i]) > 0 && (n(d) > 0 || n(h.rain?.[i]) > 0);
    }
    // The model drops a thin cover to 0 within hours even in frost. So carry it: snowfall adds, only hours above 0 °C melt it
    if (typeof d === "number") depth = Math.max(d, (depth ?? 0) + n(h.snowfall?.[i]) / 100 - MELT * Math.max(0, n(h.temperature_2m?.[i])));
  });
  const falling = n(c.snowfall) > 0 ? "snow" : n(c.rain) + n(c.showers) > 0 ? "rain" : null;
  const icy = snow24 >= 1 || FREEZING_RAIN.includes(c.weather_code) || (thaw && c.temperature_2m <= 0);
  return { raw, temp: c.temperature_2m, wind: c.wind_speed_10m, feels: windChill(c.temperature_2m, c.wind_speed_10m),
    falling, snow24, depth, cloud: Math.min(1, n(c.cloud_cover) / 100), icy, lasting: lasting(raw.daily, now) };
}

/** Snow depth lost per hour and °C above 0, m: 0.9 cm per degree-day, as measured at the airport's two stations (43 readings
 *  of a thaw day with little new snow and some left after, Oct 2025 to Dec 2026). */
const MELT = 0.009 / 24;

/** WMO weather codes for freezing drizzle and freezing rain. */
const FREEZING_RAIN = [56, 57, 66, 67];

/** Weather.lasting from the daily history up to now (unix s). */
function lasting(daily: Series | undefined, now: number) {
  const at = new Date(now * 1000), fall = Date.UTC(at.getUTCMonth() >= 6 ? at.getUTCFullYear() : at.getUTCFullYear() - 1, 8, 1) / 1000;
  let run = 0;
  for (const [i, t] of (daily?.time ?? []).entries()) {
    if (t === null || t < fall || t > now) continue;
    run = (daily!.snow_depth_mean?.[i] ?? 0) >= 0.02 ? run + 1 : 0;
    if (run === 3) return daily!.time[i - 2]! * 1000;
  }
  return null;
}

/** ?weather=-30,snow: feels -30 °C (no wind), plus `snow` (falling, 5 cm new, 20 cm down, icy), `rain` or `overcast`; ground bare unless
 *  snow; no history (fallen leaves end on the calendar). Null without it. */
export function override(search: string): Weather | null {
  const v = new URLSearchParams(search).get("weather");
  if (v === null) return null;
  const parts = v.split(","), t = parts.map(Number).find(Number.isFinite) ?? 10, snow = parts.includes("snow");
  return { raw: null, temp: t, feels: t, wind: 0, falling: snow ? "snow" : parts.includes("rain") ? "rain" : null,
    snow24: snow ? 5 : 0, depth: snow ? 0.2 : 0, cloud: parts.includes("overcast") ? 1 : snow || parts.includes("rain") ? 0.9 : 0.25, icy: snow, lasting: null, forced: true };
}

/** How much of the ground snow covers, 0..1: full from 5 cm, half near 1 cm (ECCC's "snow on the ground"). Null: no depth given. */
export const cover = (w: Weather) => (w.depth === null ? null : Math.min(1, Math.sqrt(Math.max(0, w.depth) / 0.05)));

/** New snow lying on the paving, 0..1: only while it still falls (the plows clear it after), full from 2 cm in 24 h. */
export const unplowed = (w: Weather | null) => (w?.falling === "snow" ? Math.min(1, w.snow24 / 2) : 0);

const API = "https://api.open-meteo.com/v1/forecast?" + new URLSearchParams({
  latitude: String(LAT), longitude: String(LON), past_hours: "24", forecast_hours: "6", past_days: "92", forecast_days: "1",
  timeformat: "unixtime", timezone: "America/Edmonton",
  // Canada's GEM, not the default (GFS here): against the airport's snow on the ground, Nov 2025 to Dec 2026, GEM saw snow
  // on 125 of 134 snowy days (8 false), GFS on 71 (4 false)
  models: "gem_seamless",
  current: "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,showers,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day",
  hourly: "snowfall,snow_depth,precipitation_probability,temperature_2m,rain",
  daily: "snow_depth_mean,snowfall_sum,temperature_2m_max,temperature_2m_min",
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
