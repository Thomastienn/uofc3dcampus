// Reads the public recreation pages for the Worker's /api/recreation (booking/worker.ts): what anyone may drop in to (gyms,
// skating, track, pool) and when the rooms finals are written in are booked for exams. The pool page is text (pool.ts); the
// others fill a calendar from a script, read here with a regular expression. Only activities in the tables below go out, in
// our words: the other rows are other groups' own bookings.
import { UTC_OFFSET } from "../events/read.ts";
import { readPool } from "./pool.ts";
import { ROOMS, URLS, type SourceId } from "./rooms.ts";

/** The rooms with assigned seats for finals (exams.ts REGISTRAR), as the schedules name them, to their KNA room number. */
const EXAM_ROOMS: Record<string, string> = { "Red Gym": "110", "Gold Gym": "109", "Aux Gym - KNA 117": "117", "Dance Studio - KNA 163": "163" };

/** A page's drop-in rows, lower case, to the activity in plain words. shortcut: an activity not listed is left out, as a row
 *  may be a group's own; add a new one here once it is seen on the page. */
const ACTIVITIES: Partial<Record<SourceId, Record<string, string>>> = {
  gyms: {
    "drop in open gym time": "Open gym", "drop in badminton": "Badminton drop-in", "drop in ball hockey": "Ball hockey drop-in", "drop in basketball": "Basketball drop-in",
    "drop in pickleball": "Pickleball drop-in", "drop in soccer": "Soccer drop-in", "drop in volleyball": "Volleyball drop-in",
  },
  skating: { "public skating": "Public skating", "stick, puck & rings": "Stick, puck & rings" },
  track: { "drop in running": "Track running" },
};

/** One exam booking of a room (KNA number), in ms since 1970. It is when the room is set aside, not an exam's own start. */
export interface Booking { room: string; start: number; end: number }
/** One time anyone may drop in. place: its data/places.json id; what: the activity in plain words; start, end: ms since 1970; note: the part of the place, the lanes. */
export interface Session { place: string; what: string; start: number; end: number; note?: string }
/** What one page says, by start. closed: the days ("2026-12-25") it says its place is closed. */
export interface Listed { bookings: Booking[]; sessions: Session[]; closed: string[] }
/** at: when the page was read (ms since 1970). */
export interface Page extends Listed { at: number }
/** Every page's answer; null: it did not answer, or was not understood. */
export type Recreation = Record<SourceId, Page | null>;

/** "2026,11,17,6,0,0,0", JavaScript's Date arguments in Calgary time (month from 0), in ms. */
function time(args: string): number {
  const [y, mo, d, h = 0, mi = 0] = args.split(",").map(Number);
  return Date.UTC(y, mo, d, h, mi) - UTC_OFFSET;
}

const TEXT = String.raw`'((?:[^'\\]|\\.)*)'`;
const BOOKING = new RegExp(String.raw`new Date\(([\d,]+)\),new Date\(([\d,]+)\),\d+,${TEXT},${TEXT},${TEXT}`, "g");
/** "Drop - In -  Open Gym Time" as "drop in open gym time". */
const plain = (what: string) => what.toLowerCase().replace(/^drop\s*-?\s*in\b[\s-]*/, "drop in ").trim();

/** A calendar page's exam bookings and drop-in times. Throws when it has no row it can read, unless its calendar is
 *  empty, so a changed page shows as no data, not as nothing on. */
export function readCalendar(source: SourceId, html: string): Listed {
  const all = [...html.matchAll(BOOKING)].map(([, start, end, what, , where]) => ({ start: time(start), end: time(end), what, where })).sort((a, b) => a.start - b.start);
  if (!all.length && !html.includes("CreateAppointments([])")) throw new Error(`the ${source} schedule was not understood`);
  const sessions = all.flatMap(({ what, where, start, end }) => {
    const activity = ACTIVITIES[source]?.[plain(what)], [place, note] = ROOMS[source]?.[where] ?? [];
    return activity && place ? [{ place, what: activity, start, end, ...(note && { note }) }] : [];
  });
  // these pages are drop-in times only, so rows with none of ours means they were renamed; the gyms' may all be other groups'
  if (all.length && !sessions.length && (source === "skating" || source === "track")) throw new Error(`the ${source} schedule names nothing we know`);
  return {
    bookings: all.filter((r) => /^(final )?exams?\b/i.test(r.what) && EXAM_ROOMS[r.where]).map(({ where, start, end }) => ({ room: EXAM_ROOMS[where], start, end })),
    sessions, closed: [],
  };
}

export async function fetchPage(source: SourceId, fetcher: typeof fetch = fetch, at = Date.now()): Promise<Page> {
  const r = await fetcher(URLS[source], { headers: { "User-Agent": "campus-map-schedule-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
  if (!r.ok) throw new Error(`${source} schedule: ${r.status}`);
  const html = await r.text();
  return { at, ...(source === "pool" ? readPool(html, at) : readCalendar(source, html)) };
}
