// Keeps the library's counts (read.ts) over time: the Worker's timer (booking/worker.ts) adds one reading every 10 minutes
// while TFDL is open, and /api/occupancy/history gives back the past weeks of today's weekday for usual.ts. The library's
// percentages only: nothing about any person, nor about who uses this app.
import { addDays } from "../booking/slots.ts";
import { campusIso } from "../campus/facts/hours/hours.ts";
import type { Store } from "../events/feeds.ts";
import { BUILDINGS, unit } from "../libraryhours/map.ts";
import { fetchHours } from "../libraryhours/read.ts";
import { unitAt } from "../libraryhours/state.ts";
import { isLive } from "./areas.ts";
import { fetchOccupancy, type Row } from "./read.ts";

/** t: the timer's time (ms), one reading each; at: when the library counted. rows: every row of its page by name, but for the
 *  link to its floor map, which is no reading. */
export interface Reading { t: number; at: number; rows: Record<string, [depth: number, percent: number, status: string]> }
/** Readings by campus day, "YYYY-MM-DD". */
export type History = Record<string, Reading[]>;

/** One KV entry per campus day, about 700 bytes a reading, kept for good: a year is some 25 MB. */
const key = (date: string) => `occupancy/tfdl/${date}`;
/** Weeks back that "usual" looks: about half a term, so last term's habits drop out. */
export const WEEKS = 8;

/** Adds the reading of timer time t to its day, once however often it runs. Adds nothing unless the library's hours say it
 *  is open then and its counts are of about that time. Throws, changing nothing, when a source or the store fails. */
export async function record(store: Store, t: number, fetcher: typeof fetch = fetch): Promise<void> {
  const k = key(campusIso(new Date(t)).slice(0, 10));
  const day = JSON.parse((await store.get(k)) ?? "[]") as Reading[];
  if (day.some((r) => r.t === t)) return;
  const tfdl = unit(await fetchHours(fetcher, t), BUILDINGS.TFDL);
  if (!tfdl || unitAt(tfdl, new Date(t)).state !== "open") return;
  const o = await fetchOccupancy(fetcher);
  if (!isLive(o, t) || !isLive({ ...o, at: t }, o.at)) return; // a stuck page, or a run long after its time
  const rows = Object.fromEntries(o.rows.map((r: Row) => [r.name, [r.depth, r.percent, r.status]])) as Reading["rows"];
  await store.put(k, JSON.stringify([...day, { t, at: o.at, rows }]));
}

/** GET /api/occupancy/history: the days kept of the last WEEKS weeks that fall on today's weekday, as they are stored (not
 *  parsed here, to spare the Worker's CPU time). */
export async function serveHistory(store: Store | undefined, now = new Date()): Promise<Response> {
  const today = campusIso(now).slice(0, 10), dates = Array.from({ length: WEEKS }, (_, i) => addDays(today, -7 * (WEEKS - i)));
  const days = store && (await Promise.all(dates.map((d) => store.get(key(d)))).catch(() => null));
  return new Response(days ? `{${dates.flatMap((d, i) => (days[i] ? `"${d}":${days[i]}` : [])).join()}}` : "{}", {
    status: days ? 200 : 503,
    headers: { "Content-Type": "application/json", "Cache-Control": days ? "public, max-age=300" : "no-store" },
  });
}
