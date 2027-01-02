// What a course card says of a section's seats and wait list, from the class search: as last read (/api/seats, which booking/worker.ts
// answers from the branch data/seats, scripts/fetch_seats.py), else as built in (data/seats/<term>.json; bake/courses.ts joins it to the section).
import { campusIso } from "../campus/facts/hours/hours.ts";
import { day, MAIN, type Section } from "./courses.ts";

/** A row of data/seats/<term>.json, as the page gives it: days "2026/03/01", a moment for read; null where it states no number. */
export interface SeatsRow {
  classNbr: string; status: string; seatsLeft: number | null; waitListed: number | null; waitCapacity: number | null;
  reserved: { number: string; from: string; to: string; seats: string; description: string }[]; read: string;
}
/** status: the class search's on that day too, so a row never mixes two days. left and waitCapacity are null for classes
 *  taught together, which share them. read: the campus minute, "2027-01-01T15:40". */
export interface Seats {
  status: string; left: number | null; waiting: number | null; waitCapacity: number | null;
  reserved?: { from: string; to: string; seats: number; description: string }[]; read: string;
}

const dashed = (d: string) => d.replaceAll("/", "-");
export const seatsOf = (r: SeatsRow): Seats => ({
  status: r.status, left: r.seatsLeft, waiting: r.waitListed, waitCapacity: r.waitCapacity,
  ...(r.reserved.length && { reserved: r.reserved.map((x) => ({ from: dashed(x.from), to: dashed(x.to), seats: +x.seats, description: x.description })) }),
  read: campusIso(new Date(r.read)),
});

const FILES = "https://raw.githubusercontent.com/Thomastienn/uofc3dcampus/data/seats";
/** For the Worker: a subject's rows in a term as last read. Throws when the file is not there or not what it should be. */
export async function fetchSeats(term: string, subject: string, fetcher: typeof fetch = fetch): Promise<SeatsRow[]> {
  const r = await fetcher(`${FILES}/${term}/${subject}.json`, { headers: { "User-Agent": "campus-seats-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
  if (!r.ok) throw new Error(`seats: ${r.status}`);
  const { seats } = (await r.json()) as { seats?: SeatsRow[] };
  if (!Array.isArray(seats) || !seats.length || !seats.every((s) => typeof s?.classNbr === "string" && typeof s.status === "string" && Array.isArray(s.reserved) && Date.parse(s.read) > 0)) throw new Error("seats: not the file expected");
  return seats;
}
/** The same for the app; null when there are none, and the built-in ones stay. A pinned ?date= has no live seats, as it has no live weather. */
export const loadSeats = async (term: string, subject: string): Promise<SeatsRow[] | null> => new URLSearchParams(globalThis.location?.search).has("date") ? null
  : fetch(`/api/seats/${term}/${subject}`, { signal: AbortSignal.timeout(10e3) }).then((r) => (r.ok ? (r.json() as Promise<SeatsRow[]>) : null)).catch(() => null);
/** The sections with the live seats in place of the built-in ones, unless those are newer. A main campus section the live read did not find has none: it is likely cancelled. */
export function withSeats(sections: Section[], live: SeatsRow[] | null): Section[] {
  const rows = new Map<unknown, SeatsRow>(live?.map((r) => [r.classNbr, r])), built = seatsRead(sections);
  if (!live?.length || (built && seatsOf(live[0]).read < built)) return sections;
  return sections.map((s) => { const r = rows.get(s.classNbr); return r ? { ...s, seats: seatsOf(r) } : s.location === MAIN ? { ...s, seats: undefined } : s; });
}

/** The day a term's wait lists are cleared, as the registrar prints it (`other` in data/academic_dates.json); undefined when it gives none. */
export const clearedOn = (other: { from: string | null; text: string; term: string }[], term: string) =>
  other.find((o) => o.term === term && /waitlists cleared/i.test(o.text))?.from ?? undefined;
/** Whether the wait lists read are gone by `today`. The registrar gives no hour, so a read on the day itself counts as before. */
export const waitsGone = (read: string, cleared: string | undefined, today: string) => !!cleared && read.slice(0, 10) <= cleared && cleared <= today;

/** The minute a course's seats were read: one for all its sections, as a subject is read at once. */
export const seatsRead = (sections: Section[]) => sections.find((s) => s.seats)?.seats!.read;
/** How old a schedule is, in a few words. times: the day its times were read, when that is long ago. Seats change within hours, so their day and time always show. */
export const asOf = (times: string | undefined, seats: string | undefined) =>
  !times && !seats ? "" : !seats ? `Times and seats as of ${day(times!)}` : `${times ? `Times as of ${day(times)}, seats` : "Seats as of"} ${day(seats.slice(0, 10))}, ${seats.slice(11)}`;

const count = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;
/** What stands at the end of an open section's row; "" for any other: a full or closed class can list a free seat (it goes to
 *  those waiting), which would read as one to take. */
export const seatsFree = ({ status, left }: Seats) => (status === "Open" && left ? `${count(left, "seat")} left` : "");
/** How many wait for a section, "" where that says nothing. */
export const waitLine = ({ status, waiting, waitCapacity: room, read }: Seats, cleared: string | undefined, today: string) =>
  // more can wait than the list now holds, so "of" only while it fits; an empty list matters only once the class is full
  waiting == null || waitsGone(read, cleared, today) || !(waiting || (room && status !== "Open")) ? ""
    : room && waiting <= room ? `${waiting} of ${room} waiting` : `${waiting} waiting`;
/** Each reservation in force on `today`. */
export const reservedLines = (s: Seats, today: string) =>
  (s.reserved ?? []).filter((r) => r.from <= today && today <= r.to).map((r) => `${count(r.seats, "seat")} reserved until ${day(r.to)}: ${r.description}`);
