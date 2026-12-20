// How busy Calgary's roads are at a time of day, 0..1 of the weekday PM peak: traffic.ts scales its cars by it (buses run to timetable.ts),
// and how many trips start and end at the campus lots then. Pure (no three.js).
import { academicDay, type AcademicDates } from "../../../campus/facts/hours/academic.ts";
import { isoLocal } from "../../clock.ts";

/** Share of the PM peak at each hour on the hour (local time), eased linearly between. Weekdays: the AM peak 7:00 to 9:00,
 *  a softer midday, the PM peak 15:30 to 18:00 the biggest, an evening taper and a night low of a tenth. Weekends: flatter and
 *  lower, a midday hump. Shaped on typical urban count profiles (City of Calgary traffic counts peak in the afternoon). */
const WEEKDAY = [0.13, 0.1, 0.1, 0.1, 0.12, 0.25, 0.55, 0.85, 0.85, 0.62, 0.52, 0.55, 0.6, 0.57, 0.62, 0.78, 1, 1, 0.82, 0.55, 0.42, 0.32, 0.22, 0.16];
const WEEKEND = [0.16, 0.12, 0.1, 0.1, 0.1, 0.1, 0.13, 0.18, 0.27, 0.38, 0.48, 0.56, 0.6, 0.6, 0.58, 0.55, 0.52, 0.48, 0.42, 0.36, 0.3, 0.25, 0.21, 0.18];

export type Traffic = "auto" | "off" | "light" | "normal" | "heavy";
/** Share of the peak's cars each fixed Traffic setting drives; auto follows rush(), never under light (the quietest hour). */
export const TRAFFIC = { light: 0.35, normal: 0.65, heavy: 1 } as const;
export const TRAFFIC_KEY = "campusfinder.traffic";
export const readTraffic =(saved: string | null): Traffic => (saved === "auto" || saved === "off" || Object.hasOwn(TRAFFIC, saved ?? "") ? (saved as Traffic) : "auto");
/** The share of cars driving at date under setting t. */
export const carShare = (t: Traffic, date: Date, a: AcademicDates | null) => (t === "auto" ? Math.max(TRAFFIC.light, rush(date, a)) : t === "off" ? 0 : TRAFFIC[t]);

/** The university's kind of day: date is in the browser's time, as sceneDate gives it. */
const kindOf = (date: Date, a: AcademicDates | null) => academicDay(a, isoLocal(date).slice(0, 10)).kind;

/** A day the university is closed drives like a weekend. A term break does not: the rest of the city goes to work. */
export function rush(date: Date, a: AcademicDates | null) {
  const h = date.getHours() + date.getMinutes() / 60, t = date.getDay() % 6 === 0 || kindOf(date, a) === "closure" ? WEEKEND : WEEKDAY;
  const i = Math.floor(h), f = h - i;
  return t[i] + (t[(i + 1) % 24] - t[i]) * f;
}

/** The shares of trips that start and that end at a lot (route.ts, the rest at the map's edge): the mornings of class days
 *  drive in to campus, the afternoon peak drives out. Any other day has a weekend's few; one of an unknown kind goes by its week day. */
export function lotTrips(date: Date, a: AcademicDates | null) {
  const h = date.getHours(), kind = kindOf(date, a);
  if (date.getDay() % 6 === 0 || (kind !== "classes" && kind !== "unknown")) return [0.15, 0.15];
  return h >= 6 && h < 10 ? [0.1, 0.45] : h >= 15 && h < 19 ? [0.4, 0.1] : [0.25, 0.2];
}
