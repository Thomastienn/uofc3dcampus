// Reads the library's LibCal hours for the Worker's /api/hours (booking/worker.ts): api_hours_today.php (which unit sits
// under which library) and api_hours_grid.php (each unit's hours by date, this week and next). Every field the source gives
// is kept. Calgary dates, as the source prints them; the clock the visitor sees is campus time (campus/facts/hours/hours.ts).
import { UTC_OFFSET } from "../events/read.ts";

const BASE = "https://workrooms.ucalgary.ca";
export const TODAY = `${BASE}/api_hours_today.php?lid=0&format=json`;
export const GRID = `${BASE}/api_hours_grid.php?lid=0&format=json&weeks=2`;
/** The library's own hours page, for the card's Sources. */
export const PAGE = "https://library.ucalgary.ca/hours/";

/** One day of one unit. status: "open" has `hours` ("7am" to "8pm"; a `to` before `from` runs past midnight), "closed", "text"
 *  (`text`: "CLOSED FOR EXAMS", "By Appointment", "CARD ACCESS") or "not-set". rendered: the source's own words for the day.
 *  currently_open: as the source worked it out when it was read, so old once read. */
export interface Day { date: string; status: "open" | "closed" | "text" | "not-set"; hours: { from: string; to: string }[]; text?: string; rendered: string; currently_open?: boolean }
/** One unit: a library (category "library", no parent_lid) or a service, cafe or gallery inside one (parent_lid: the library's lid). */
export interface Unit {
  lid: number; name: string; category: string; parent_lid?: number; desc: string; url: string; contact: string; lat: string; long: string; color: string; fn: string;
  days: Day[];
}
/** at: when this Worker read the source (ms since 1970). */
export interface LibraryHours { at: number; units: Unit[] }

interface Times { status: Day["status"]; hours?: Day["hours"]; text?: string; currently_open?: boolean }
interface RawDay { date: string; times: Times; rendered: string }
type Raw = { lid: number; name: string; parent_lid?: number; [k: string]: unknown };
const day = (date: string, t: Times, rendered: string): Day =>
  ({ date, status: t.status, hours: t.hours ?? [], ...(t.text !== undefined && { text: t.text }), rendered, ...(t.currently_open !== undefined && { currently_open: t.currently_open }) });

/** Today's date in Calgary, "YYYY-MM-DD". */
const calgaryDate = (at: number) => new Date(at + UTC_OFFSET).toISOString().slice(0, 10);

/** The two answers as one list. A source that is not understood throws, so a changed API shows as no data, not as closed
 *  libraries. The grid is optional: without it each unit has today only (from the today answer, dated by `at`). */
export function readHours(today: unknown, grid: unknown, at: number): LibraryHours {
  const list = (x: unknown): Raw[] => {
    const l = (x as { locations?: unknown } | null)?.locations;
    if (!Array.isArray(l) || !l.length || l.some((u) => typeof u?.lid !== "number" || typeof u.name !== "string")) throw new Error("the library's hours were not understood");
    return l;
  };
  const weeks = new Map<number, RawDay[]>();
  if (grid) for (const u of list(grid)) weeks.set(u.lid, (u.weeks as Record<string, RawDay>[]).flatMap((w) => Object.values(w)));
  const units = list(today).map(({ day: _, times, rendered, ...u }): Unit => {
    const days = weeks.get(u.lid)?.map((d) => day(d.date, d.times, d.rendered)) ?? [day(calgaryDate(at), times as Times, rendered as string)];
    return { desc: "", url: "", contact: "", lat: "", long: "", color: "", fn: "", ...u, days } as Unit;
  });
  return { at, units };
}

export async function fetchHours(fetcher: typeof fetch = fetch, at = Date.now()): Promise<LibraryHours> {
  const get = async (url: string) => {
    const r = await fetcher(url, { headers: { "User-Agent": "campus-map-hours-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
    if (!r.ok) throw new Error(`hours: ${r.status}`);
    return r.json();
  };
  const [today, grid] = await Promise.all([get(TODAY), get(GRID).catch(() => null)]);
  return readHours(today, grid, at);
}
