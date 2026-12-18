// The words of the road cards, of the Road conditions switch and of its notice. Pure. Times are Calgary's wall clock (UTC-6, as events/read.ts).
import { UTC_OFFSET } from "../events/read.ts";
import type { Picked, RoadState } from "./live.ts";
import { RADIUS_M, type Detour, type Incident, type Kind } from "./read.ts";

const wall = (ms: number) => new Date(ms + UTC_OFFSET);
const key = (ms: number) => wall(ms).toISOString().slice(0, 10);
/** "1:24 a.m." */
export const clock = (ms: number) => wall(ms).toLocaleTimeString("en-CA", { timeZone: "UTC", hour: "numeric", minute: "2-digit" });
/** "1:24 a.m." today, else "Dec 15, 1:24 a.m.". */
export const when = (ms: number, now = Date.now()) =>
  key(ms) === key(now) ? clock(ms) : `${wall(ms).toLocaleDateString("en-CA", { timeZone: "UTC", month: "short", day: "numeric" })}, ${clock(ms)}`;
/** "just now", "12 min ago", "3 h ago", "2 days ago". */
export function ago(ms: number, now = Date.now()) {
  const m = Math.max(0, Math.floor((now - ms) / 60e3));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} days ago`;
}

export const KIND: Record<Picked["kind"], string> = { incident: "Traffic incident", detour: "Construction detour", camera: "Traffic camera" };
export const nameOf = (p: Picked) => (p.kind === "camera" ? p.item.name : p.item.what);

/** When an incident was reported, and changed since. */
export const reported = (i: Incident, now = Date.now()) =>
  `Reported ${when(i.start, now)} (${ago(i.start, now)})${i.updated - i.start >= 60e3 ? `, updated ${when(i.updated, now)} (${ago(i.updated, now)})` : ""}`;
/** When a detour is on. */
export const span = (d: Detour, now = Date.now()) =>
  d.start > now ? `Starts ${when(d.start, now)}, until ${when(d.end, now)}` : `${d.end < now ? "Ended" : "On now, until"} ${when(d.end, now)}`;

const n = (k: number, one: string) => `${k || "no"} ${one}${k === 1 ? "" : "s"}`;
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

/** What of the roads is not known now and why; "" when every list answered. A list with no answer never reads as an empty one. */
export function trouble({ data, tried, failed }: RoadState): string {
  if (!data) return tried ? "Road conditions are unknown: the City of Calgary's data could not be read. Trying again every 2 minutes." : "";
  const lost = data.failed, old = failed ? `The City's data could not be read just now: road conditions are from ${when(data.at)} and may have changed.` : "";
  const lists = lost.length ? `${upper(lost.join(" and "))} are unknown: the City's ${lost.length === 1 ? "list" : "lists"} did not answer.` : "";
  return [lists, old].filter(Boolean).join(" ");
}

/** The switch's line while the layer is on: what is on the map, and what is missing. */
export function summary(s: RoadState): string {
  const { data } = s;
  if (!data) return trouble(s) || "Loading…";
  const has = (Object.entries({ incidents: "incident", detours: "detour", cameras: "camera" }) as [Kind, string][]).filter(([k]) => !data.failed.includes(k));
  return `As of ${when(data.at)}: ${has.map(([k, one]) => n(data[k].length, one)).join(", ")} within ${RADIUS_M / 1000} km of campus. ${trouble(s)}`.trim();
}
