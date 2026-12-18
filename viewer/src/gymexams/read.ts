// Reads Active Living's public gym and studio schedules for the Worker's /api/gym-exams (booking/worker.ts): when the rooms
// finals are written in are booked for exams. The pages fill a calendar from a script, read here with a regular expression.
// Only exam bookings go out: the rest are other groups' own.
import { UTC_OFFSET } from "../events/read.ts";

const SITE = "https://schedules.oval.ucalgary.ca/";
export const PAGES = [`${SITE}KnesGyms.aspx`, `${SITE}KnesStudios.aspx`];
/** The rooms with assigned seats for finals (exams.ts REGISTRAR), as the schedules name them, to their KNA room number. */
const ROOMS: Record<string, string> = { "Red Gym": "110", "Gold Gym": "109", "Aux Gym - KNA 117": "117", "Dance Studio - KNA 163": "163" };

/** One exam booking of a room (KNA number), in ms since 1970. It covers setting up too, so it is not an exam's own start. */
export interface Booking { room: string; start: number; end: number }
/** at: when the schedules were read (ms since 1970). */
export interface GymExams { at: number; bookings: Booking[] }

/** "2026,11,17,6,0,0,0", JavaScript's Date arguments in Calgary time (month from 0), in ms. */
function time(args: string): number {
  const [y, mo, d, h = 0, mi = 0] = args.split(",").map(Number);
  return Date.UTC(y, mo, d, h, mi) - UTC_OFFSET;
}

const TEXT = String.raw`'((?:[^'\\]|\\.)*)'`;
const BOOKING = new RegExp(String.raw`new Date\(([\d,]+)\),new Date\(([\d,]+)\),\d+,${TEXT},${TEXT},${TEXT}`, "g");

/** A schedule's exam bookings. Throws when it lists no booking at all, so a changed page shows as no data, not as no exams. */
export function readPage(html: string): Booking[] {
  const all = [...html.matchAll(BOOKING)];
  if (!all.length) throw new Error("the gym schedule was not understood");
  return all.filter(([, , , what, , where]) => /^(final )?exams?\b/i.test(what) && ROOMS[where])
    .map(([, start, end, , , where]) => ({ room: ROOMS[where], start: time(start), end: time(end) }));
}

export async function fetchGymExams(fetcher: typeof fetch = fetch, at = Date.now()): Promise<GymExams> {
  const pages = await Promise.all(PAGES.map(async (page) => {
    const r = await fetcher(page, { headers: { "User-Agent": "campus-map-schedule-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
    if (!r.ok) throw new Error(`gym schedule: ${r.status}`);
    return readPage(await r.text());
  }));
  return { at, bookings: pages.flat().sort((a, b) => a.start - b.start) };
}
