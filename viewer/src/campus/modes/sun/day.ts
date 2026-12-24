// The days and times the sun map can show: when the sun is up over campus, the days to pick from, and the map's colours. Pure (no DOM).
import { campusIso, fromCampusIso } from "../../facts/hours/hours.ts";
import { sunAt } from "../../../life/clock.ts";
import type { Row } from "../mapModes.ts";

const MIN = 60_000, HOUR = 60 * MIN;
/** The slider's step. */
export const STEP = 5 * MIN;
/** The sun's middle at sunrise and sunset, degrees: its upper edge on a level horizon, bent up by the air (the usual definition). */
const RISE = -0.833;
/** Solar noon on campus, hours past midnight there, to within a quarter hour the year round. */
const NOON = 13.6;

/** Campus wall time, "15:40". */
export const clock = (t: number) => campusIso(new Date(t)).slice(11);
const dateOf = (t: number) => campusIso(new Date(t)).slice(0, 10);

/** Sunrise and sunset on campus on a date, "2026-06-21", ms since 1970. */
export interface Light { rise: number; set: number }
export function light(date: string): Light {
  const noon = fromCampusIso(`${date}T00:00`).getTime() + NOON * HOUR;
  // the sun climbs all morning and sinks all afternoon: halve towards the crossing
  const cross = (up: number, down: number) => {
    while (Math.abs(up - down) > 1000) {
      const m = (up + down) / 2;
      if (sunAt(new Date(m)).elevation > RISE) up = m; else down = m;
    }
    return Math.round((up + down) / 2);
  };
  return { rise: cross(noon, noon - 12 * HOUR), set: cross(noon, noon + 12 * HOUR) };
}

/** A day to pick. name: on its button; date: as light() takes it. */
export interface Day { name: string; date: string }
/** Today, or tomorrow once the sun has set, and this year's longest and shortest day. */
export function days(now: number): Day[] {
  const today = dateOf(now), over = now >= light(today).set, year = today.slice(0, 4);
  return [over ? { name: "Tomorrow", date: dateOf(now + 24 * HOUR) } : { name: "Today", date: today },
    { name: "Jun 21", date: `${year}-06-21` }, { name: "Dec 21", date: `${year}-12-21` }];
}
/** Where the slider starts: now, or the next sunrise while the sun is down. */
export const first = (now: number) => { const { rise, set } = light(days(now)[0].date); return Math.min(set, Math.max(rise, now)); };
/** The same time of day on another date, or that day's sunrise or sunset when it is dark then. */
export const moved = (at: number, date: string) => { const { rise, set } = light(date); return Math.min(set, Math.max(rise, fromCampusIso(`${date}T${clock(at)}`).getTime())); };

/** Shade to sun, and few hours to many: dark to light, so it also reads without colour vision. */
export const NOW = ["#39487c", "#ffd45e"] as const;
export const HOURS = ["#29336b", "#5c4b8f", "#a3557f", "#de7560", "#f6ae4c", "#ffe88a"];
/** Hours between two of HOURS, so a day's length takes most of them. */
export const hourStep = ({ rise, set }: Light) => ((set - rise) / HOUR <= 10 ? 2 : (set - rise) / HOUR <= 15 ? 3 : 4);
/** What the colours mean, most sun first. */
export function key(view: "now" | "day", l: Light): Row[] {
  if (view === "now") return [{ color: NOW[1], label: "In the sun" }, { color: NOW[0], label: "In shade" }];
  const step = hourStep(l), most = (l.set - l.rise) / HOUR;
  return HOURS.map((color, i) => ({ color, label: `${i * step} h` })).filter((_, i) => i * step <= most).reverse();
}

/** How long this place keeps the sun it has at `at`: the first moment, by STEP, it is in shade; the sunset if none. */
export function until(at: number, set: number, inSun: (t: number) => boolean): number {
  let t = at;
  while ((t += STEP) < set) if (!inSun(t)) return t;
  return set;
}
/** Parts of the day the hours are added up from, about a quarter of an hour each, and the middle of each. */
export const parts = ({ rise, set }: Light) => { const n = Math.round((set - rise) / (15 * MIN)); return { n, mid: (k: number) => rise + ((k + 0.5) * (set - rise)) / n }; };
/** Hours of sun, in words: "about 5½ h of sun". Told to the half hour: the parts are a quarter each. */
export function hoursSay(h: number) {
  const half = Math.round(h * 2) / 2;
  return half < 0.5 ? "Hardly any sun" : `About ${Math.floor(half) || ""}${half % 1 ? "½" : ""} h of sun`;
}
