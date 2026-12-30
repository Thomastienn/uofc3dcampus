// Where the library's study areas (read.ts) are on our TFDL plans, how their rows are named here, and which has the most
// space. Pure (no DOM, no store).
import type { Occupancy, Row } from "./read.ts";

/** The rooms an area covers, read by eye off the floor maps the library's page links to. The first carries the area's
 *  label and is the one shown on the map for the emptiest area. guess: how the rooms were matched where the two plans disagree. */
export interface Area { f: string; rooms: string[]; guess?: string }
export const AREAS: Record<string, Area> = {
  "1st Floor": { f: "TFDL/F01", rooms: ["150", "150A", "150B", "150C", "150D", "150E", "151", "151B", "151C", "151Y", "156Z", "157", "157Z", "158", "159", "102Z"] },
  "TFDL 2nd FLR": { f: "TFDL/F02", rooms: ["260", "260B", "260C", "261", "261A", "264Z", "265Z", "266Z"] },
  "TFDL 2nd FLR Group and Quiet Study": { f: "TFDL/F02", rooms: ["260A", "260D", "260E", "260F", "260G", "260H", "260J", "261Z", "262Z", "263Z"] },
  "TFDL 2nd FLR East Group Study": {
    f: "TFDL/F02", rooms: ["213", "210A", "210B", "210C", "210G", "210H", "210J"],
    guess: "the library's map numbers these 210 and 211A to 211F; matched to our older plan by size and layout",
  },
  "TFDL 3rd FLR": { f: "TFDL/F03", rooms: ["340", "354", "352", "350A", "350B", "350C", "350D", "350E", "350F", "350G", "350H", "340Z", "351Z", "352Z"] },
  "TFDL 3rd FLR NE Corner": { f: "TFDL/F03", rooms: ["350", "351"] },
  "TFDL 4th FLR": { f: "TFDL/F04", rooms: ["450", "451", "449", "449A", "443", "440", "443Z", "449Z", "450Z"] },
  "TFDL 4th FLR 440s": { f: "TFDL/F04", rooms: ["440B", "440A", "440C", "440D"] },
  "TFDL 4th FLR South": { f: "TFDL/F04", rooms: ["442", "441", "441Z"] },
  "TFDL 5th FLR": { f: "TFDL/F05", rooms: ["542", "540", "541", "541A", "541Z", "543", "543A", "544", "544A", "545", "550Z"] },
  "TFDL 5th FLR NE Corner": { f: "TFDL/F05", rooms: ["547", "546"] },
  "TFDL 5th FLR Grad Commons (Restricted Access)": { f: "TFDL/F05", rooms: ["550A"] },
  "6th Floor": { f: "TFDL/F06", rooms: ["620", "610", "610Z", "611", "611A", "612", "612Z", "620A", "621", "622", "623", "625", "632Z"] },
};

/** "TFDL 3rd FLR NE Corner" as "NE Corner" under its floor; the row named only after the floor is its main area. */
export const areaName = (name: string) => name.replace(/^TFDL \w+ FLR\s*/, "") || "Main area";

/** The colour of a row, by the library's own word for it, so colour and word never disagree; gray for a word we do not know. */
const TONES = { "not busy": "success", busy: "warning", "very busy": "error" } as const;
export const tone = (status: string) => TONES[status.toLowerCase() as keyof typeof TONES] ?? "neutral";

/** Counts older than this are not shown as live. */
export const STALE = 15 * 60e3;
export const isLive = (o: Occupancy | null, now = Date.now()): o is Occupancy => !!o && now - o.at < STALE;

/** How full TFDL is, 0 to 100. The library gives no total, only floors (depth 0), and not their sizes: so the plain average of the
 *  floors; NaN with none. */
export function fullness(rows: Pick<Row, "depth" | "percent">[]) {
  const floors = rows.filter((r) => !r.depth);
  return floors.reduce((sum, r) => sum + r.percent, 0) / floors.length;
}

/** The rows with no study areas under them: these do not count the same seats twice. */
export const leaves = (rows: Row[]) => rows.filter((r, i) => !(rows[i + 1]?.depth > r.depth));

/** The least full area anyone may use that our plans have; undefined when there is none. */
export const mostSpace = (rows: Row[]): Row | undefined =>
  leaves(rows).filter((r) => AREAS[r.name] && !/restricted/i.test(r.name)).sort((a, b) => a.percent - b.percent)[0];
