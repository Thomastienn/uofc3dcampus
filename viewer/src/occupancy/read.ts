// Reads the library's own page of how full each TFDL floor is, for the Worker's /api/occupancy (booking/worker.ts).
// The page is plain HTML with one table, read here with regular expressions as the Worker has no DOM. Every column is kept.
import { UTC_OFFSET } from "../events/read.ts";

export const PAGE = "https://library.ucalgary.ca/occupancy/tfdl";

/** One row: a floor (depth 0) or a study area on the floor above it (depth 1). status, percent: as the page says them. */
export interface Row { name: string; depth: number; status: string; percent: number; map?: string }
/** at: when the library last counted (ms since 1970); stamp: the same as the page words it. */
export interface Occupancy { at: number; stamp: string; rows: Row[] }

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "Friday, 11 December 2026 19:31:33 MST" in ms. Never Date.parse: the page says MST but its clock is at UTC-6, as
 *  Calgary is all year since 2026, and Date.parse takes MST as UTC-7. */
function time(stamp: string): number {
  const m = /(\d{1,2}) (\w+) (\d{4}) (\d\d):(\d\d):(\d\d)/.exec(stamp), month = m ? MONTHS.indexOf(m[2]) : -1;
  return m && month >= 0 ? Date.UTC(+m[3], month, +m[1], +m[4], +m[5], +m[6]) - UTC_OFFSET : NaN;
}

const text = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

/** The page's table. Throws when the table or its time cannot be read, so a changed page shows as no data, not as empty floors. */
export function readPage(html: string): Occupancy {
  const rows = [...html.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gs)].flatMap(([, tr]): Row[] => {
    const depth = /--depth:\s*(\d+)/.exec(tr), percent = /--percentage:\s*(\d+)/.exec(tr), map = /<a\b[^>]*href="([^"]+)"/.exec(tr);
    const [name, status] = [...tr.matchAll(/<td\b[^>]*>(.*?)<\/td>/gs)].map((c) => text(c[1]));
    return depth && percent && name ? [{ name, depth: +depth[1], status, percent: +percent[1], ...(map && { map: new URL(map[1], PAGE).href }) }] : [];
  });
  const stamp = text(/Last Updated:([^<]*)/.exec(html)?.[1] ?? ""), at = time(stamp);
  if (!rows.length || Number.isNaN(at)) throw new Error("the library's occupancy page was not understood");
  return { at, stamp, rows };
}

export async function fetchOccupancy(fetcher: typeof fetch = fetch): Promise<Occupancy> {
  const r = await fetcher(PAGE, { headers: { "User-Agent": "campus-map-occupancy-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
  if (!r.ok) throw new Error(`occupancy: ${r.status}`);
  return readPage(await r.text());
}
