// Calgary's sun and season from a date: where the sun is (NOAA's low-precision solar position, good to ~0.5 degrees),
// how dark it is, and how wintry. No three.js. ?time=HH:MM and ?date=MM-DD
// (this year's) or YYYY-MM-DD in the URL pin the clock, to look at night or winter by day.

export const LAT = 51.078, LON = -114.13;
const RAD = Math.PI / 180;

/** The date to show: now, with ?time= and ?date= (the browser's local time) replacing their parts. */
export function sceneDate(search: string, now = new Date()) {
  const p = new URLSearchParams(search), d = new Date(now);
  const t = p.get("time")?.match(/^(\d{1,2}):(\d{2})$/);
  if (t) d.setHours(+t[1], +t[2], 0, 0);
  const ymd = p.get("date")?.match(/^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})$/);
  if (ymd) d.setFullYear(+(ymd[1] ?? d.getFullYear()), +ymd[2] - 1, +ymd[3]);
  return d;
}

const pad = (n: number) => String(n).padStart(2, "0");
/** d as the local "YYYY-MM-DDTHH:MM" the dev clock picker reads. */
export const isoLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** search with ?date= and ?time= set from a local "YYYY-MM-DDTHH:MM", or both removed when iso is undefined. */
export function withClock(search: string, iso?: string) {
  const p = new URLSearchParams(search), m = iso?.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  p.delete("time");
  p.delete("date");
  if (m) (p.set("date", m[1]), p.set("time", m[2]));
  return `?${p}`;
}

/** The Settings picks for the clock: Auto follows the real date (or ?time= / ?date=); a pick holds the light or the season at
 *  the moment it shows best. */
export const TIMES = { auto: "Auto", sunrise: "Sunrise", noon: "Noon", sunset: "Sunset", night: "Night" } as const;
export const SEASONS = { auto: "Auto", spring: "Spring", summer: "Summer", fall: "Fall", winter: "Winter" } as const;
/** The Weather pick, for the map alone: routes and the weather pill keep the real weather. */
export const SKIES = { auto: "Auto", clear: "Clear", cloudy: "Cloudy", rain: "Rain", snow: "Snow" } as const;
export type Clock = { time: keyof typeof TIMES; season: keyof typeof SEASONS; weather: keyof typeof SKIES };
export const CLOCK: Clock = { time: "auto", season: "auto", weather: "auto" };
export const CLOCK_KEY = "campusfinder.clock";

/** Saved picks from read() (JSON); a missing or unknown pick, bad JSON or a throwing read() is Auto. */
export function readClock(read: () => string | null): Clock {
  let o: Partial<Record<keyof Clock, unknown>> = {};
  try {
    o = JSON.parse(read() ?? "{}") ?? {};
  } catch {}
  const pick = <K extends string>(v: unknown, names: Record<K, string>) => (typeof v === "string" && v in names ? (v as K) : ("auto" as K));
  return { time: pick(o.time, TIMES), season: pick(o.season, SEASONS), weather: pick(o.weather, SKIES) };
}

/** Each season's signature day, [month, day] in year y: spring is Bermuda Shorts Day (the second Friday of April: beach
 *  umbrellas on the thaw, bare trees), summer mid-July, fall Oct 12 (full gold, a fifth shed, pumpkins and leaf piles, no snow
 *  yet), winter Jan 13 (the snowiest point, water frozen). */
const SEASON_DAY: Record<Exclude<Clock["season"], "auto">, (y: number) => [number, number]> = {
  spring: (y) => [3, 8 + ((12 - new Date(y, 3, 8).getDay()) % 7)],
  summer: () => [6, 15],
  fall: () => [9, 12],
  winter: () => [0, 13],
};
/** Sunrise and sunset: the sun this many degrees up, golden (palette.ts golden() near full) yet still lighting the campus. */
const LOW_SUN = 3;
const STEP = 5 * 60e3;

/** d's day at the picked time, found from the sun so it holds in any season and time zone: noon and night at the sun's highest
 *  and lowest (solar noon and midnight), sunrise and sunset as it passes LOW_SUN. */
function timeOf(d: Date, time: Exclude<Clock["time"], "auto">) {
  const day = new Date(d).setHours(0, 0, 0, 0), ts = Array.from({ length: 864e5 / STEP }, (_, i) => day + i * STEP);
  const e = (t: number) => sunAt(new Date(t)).elevation;
  const most = (sign: number) => ts.reduce((a, t) => (sign * e(t) > sign * e(a) ? t : a));
  if (time === "noon") return most(1);
  if (time === "night") return most(-1);
  const rising = time === "sunrise";
  return ts.find((t) => (e(t) < LOW_SUN) === rising && (e(t + STEP) >= LOW_SUN) === rising) ?? most(1);
}
/** timeOf by day and time: effects ask every frame, and finding it takes 0.16 ms. */
const times = new Map<string, number>();

/** The Theme pick: Auto is dark while the scene's night is, Device as the phone or computer is set. */
export const THEMES = { auto: "Auto", device: "Device", light: "Light", dark: "Dark" } as const;
export type Theme = keyof typeof THEMES;
export const THEME_KEY = "campusfinder.theme";
/** A saved pick, or ?theme= over it; anything else is Auto. */
export const readTheme = (saved: string | null): Theme => (saved !== null && Object.hasOwn(THEMES, saved) ? (saved as Theme) : "auto");

export const DARK_DEVICE = "(prefers-color-scheme: dark)";
/** Light or dark as t asks for now; null: as the scene. */
export const asked = (t: Theme) => (t === "auto" ? null : t === "device" ? (globalThis.matchMedia?.(DARK_DEVICE).matches ? "dark" : "light") : t);

/** d as the picks show it: Auto leaves its part as it is. */
export function pinned(d: Date, c: Pick<Clock, "time" | "season">) {
  const p = new Date(d);
  if (c.season !== "auto") p.setMonth(...SEASON_DAY[c.season](p.getFullYear()));
  if (c.time !== "auto") {
    const key = `${p.toDateString()} ${c.time}`;
    if (!times.has(key)) times.set(key, timeOf(p, c.time));
    p.setTime(times.get(key)!);
  }
  return p;
}

/** The moment shown: d by the picks. A Light or Dark theme turns an Auto time of day to noon or night where it is not already. */
export function shownDate(d: Date, c: Clock, theme: Theme) {
  const p = pinned(d, c), want = asked(theme), dark = want === "dark";
  return !want || c.time !== "auto" || isNight(p) === dark ? p : pinned(p, { time: dark ? "night" : "noon", season: "auto" });
}

/** Sun direction in world axes (x east, y up, z south), unit length, and its elevation in degrees (negative: below the horizon). */
export function sunAt(date: Date) {
  const day = (date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / 864e5; // fractional day of the year, UTC
  const g = (2 * Math.PI / 365) * day;
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const utcMin = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const ha = ((utcMin + eqt + 4 * LON) / 4 - 180) * RAD; // hour angle: 0 at solar noon
  const lat = LAT * RAD;
  const sinE = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha);
  const e = Math.asin(sinE);
  // azimuth clockwise from north
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)) + Math.PI;
  const c = Math.cos(e);
  return { x: Math.sin(az) * c, y: sinE, z: -Math.cos(az) * c, elevation: e / RAD };
}

/** 1 by day, 0 by night, easing through civil twilight (sun 6 degrees under to 6 over the horizon). */
export const daylight = (elevation: number) => Math.min(1, Math.max(0, (elevation + 6) / 12));

/** Dark out: the sun is over 3 degrees under. */
export const isNight = (date: Date) => daylight(sunAt(date).elevation) < 0.25;

/** Day of the year, 0 on Jan 1. */
const dayOf = (date: Date) => (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 1)) / 864e5;

/** Days from Jan 25, the depth of winter, either way round the year. */
function fromMidwinter(date: Date) {
  return Math.abs(((dayOf(date) - 25 + 365 + 182) % 365) - 182);
}

/** How snowy the date is, 0..1. Calgary airport (ECCC 1981-2010) has 1 cm or more on the ground on 61% of January days, 39% of
 *  November and 41% of March, 15% of April, 10% of October: the year's snowiest point is about Jan 13. Fall: none in October (its
 *  early snows rarely last, and the trees still hold leaves), full by Nov 22. Spring: full to Feb 12, half by Mar 21, then the late
 *  March sun melts it fast: thin leftover patches (drifts, shade) through early April, none by Apr 19. Over half from about Nov 11
 *  to Mar 20. By calendar, not real weather (chinooks melt it mid-winter, April storms bring it back): the snow shown follows the
 *  weather feed when live (hooks.ts snowCover), this when not, and the season, ice and green-up follow this always. */
export function winter(date: Date) {
  const d = ((dayOf(date) - 12 + 365 + 182) % 365) - 182; // days from Jan 13, negative before
  const w = d < 0 ? (73 + d) / 21 : d < 67 ? 1 - (d - 30) / 74 : 0.5 * Math.max(0, (96 - d) / 29) ** 2;
  return Math.min(1, Math.max(0, w));
}

/** Snow ducks (seasonal.ts) are out while snow is on the ground: snow, the cover shown (hooks.ts snowCover), the calendar's by default. */
export const ducksOut = (date: Date, snow = winter(date)) => snow > 0.5;

/** Bermuda Shorts Day (seasonal.ts): the second Friday of April. shortcut: the university sets the real date each year; a fixed
 *  rule until that date is fed in. */
export const bsd = (date: Date) => date.getMonth() === 3 && date.getDay() === 5 && date.getDate() >= 8 && date.getDate() <= 14;

/** How bare the deciduous trees are, 0..1. Fall (kinds.ts autumn): aspens start turning about Sep 12, peak gold about Oct 8,
 *  shed from Oct 1, half down about Oct 18, bare by Nov 5 (Calgary reports put the peak in late September to early October,
 *  most leaves down by late October). Spring: aspen and poplar budburst about May 5, crowns filled in by Jun 1 (fresh() tints them). */
export function bare(date: Date) {
  const d = fromMidwinter(date), fall = date.getMonth() >= 6;
  return Math.min(1, Math.max(0, fall ? (135 - d) / 54 : (126 - d) / 27));
}

const ramp = (a: number, b: number, x: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
// Spring, by day of the year (non-leap; May 1 is 120, Jun 1 is 151). Calgary references: City of Calgary Spring Clean-up sweeps
// the winter's sanding gravel from mid-April into June (calgary.ca/sweep); dandelions bloom in a frenzy late May to early June
// (calgary.ca/parks/pests/dandelions.html, Edgemont community association); crabapples flower mid-May to early June
// (curiocity.com/cherry-blossom-calgary-alberta). shortcut: by calendar; a cold or warm spring shifts it all by a week or two.

/** How green the lawns have come up after the winter, 0..1: matted straw once the snow goes, greening from Apr 15 to May 15. */
export const greenUp = (date: Date) => ramp(104, 134, dayOf(date));
/** How new the broadleaf leaves are, 0..1: small pale yellow-green at budburst, darkening to summer green by mid-June. */
export const fresh = (date: Date) => (date.getMonth() === 4 || date.getMonth() === 5 ? 1 - ramp(136, 166, dayOf(date)) : 0);
/** Crabapple and chokecherry blossom, 0..1: opening from May 14, full May 22 to Jun 1, petals gone by Jun 9. */
export const bloom = (date: Date) => Math.min(ramp(133, 141, dayOf(date)), 1 - ramp(151, 159, dayOf(date)));
/** Dandelions on the lawns, 0..1: from May 12, full May 25 to Jun 5, gone to seed by Jun 20. */
export const dandelions = (date: Date) => Math.min(ramp(131, 144, dayOf(date)), 1 - ramp(155, 170, dayOf(date)));
/** Winter's sanding gravel on the roads and paths, 0..1: all spring till the sweepers come, swept from Apr 20 to May 31. */
export const grit = (date: Date) => (date.getMonth() < 6 ? 1 - ramp(109, 150, dayOf(date)) : 0);

/** Pumpkins and straw bales by the doors (seasonal.ts): harvest decor from the fall equinox week to the end of October. */
export const harvest = (date: Date) => (date.getMonth() === 8 && date.getDate() >= 20) || date.getMonth() === 9;

/** Fallen leaves lie (litter.ts, leaves.ts): in fall until the first snow that stays, which clears them for good: `lasting`
 *  (unix ms, the weather's) or at the latest the calendar's (winter() past half, about Nov 12), so never into December; and
 *  not while snow (cover 0..1, as ducksOut) hides them. */
export const leavesLie = (date: Date, snow = winter(date), lasting: number | null = null) =>
  date.getMonth() >= 6 && winter(date) <= 0.5 && (lasting === null || date.getTime() < lasting) && snow <= 0.5;
/** Raked leaf piles (seasonal.ts): once a third of the leaves are down, while leaves lie. */
export const leafPiles = (date: Date, snow = winter(date), lasting: number | null = null) => bare(date) > 0.5 && leavesLie(date, snow, lasting);

export type Season = "winter" | "spring" | "summer" | "fall";
/** The season the scene shows: winter while snow lies, spring or fall while the broadleaf trees are bare or turning. */
export function season(date: Date): Season {
  if (winter(date) > 0.5) return "winter";
  if (bare(date) > 0) return date.getMonth() < 6 ? "spring" : "fall";
  return "summer";
}
