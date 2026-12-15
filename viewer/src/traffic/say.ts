// The words of the road cards and of the Road conditions switch. Pure. Times are Calgary's wall clock (UTC-6, as events/read.ts).
import { UTC_OFFSET } from "../events/read.ts";
import type { RoadState } from "./live.ts";
import { RADIUS_M } from "./read.ts";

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
const n = (k: number, one: string, many = `${one}s`) => (k ? `${k} ${k === 1 ? one : many}` : `no ${many}`);

/** The switch's line while the layer is on: what is on the map, or why nothing is. */
export function summary({ data, tried, failed }: RoadState): string {
  if (!data) return tried ? "The City of Calgary did not answer. Try again later." : "Loading…";
  const list = [
    data.failed.includes("incidents") ? "incident list not answered" : n(data.incidents.length, "incident"),
    data.failed.includes("detours") ? "detour list not answered" : n(data.detours.length, "detour"),
    data.failed.includes("cameras") ? "camera list not answered" : n(data.cameras.length, "camera"),
  ].join(", ");
  return `${list[0].toUpperCase()}${list.slice(1)} within ${RADIUS_M / 1000} km of campus. As of ${clock(data.at)}${failed ? "; the latest read failed" : ""}.`;
}
