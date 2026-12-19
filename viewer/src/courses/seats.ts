// What a course card says of a section's seats and wait list, from the class search on one day (data/seats/<term>.json,
// scripts/fetch_enrolment.py; bake/courses.ts joins it to the section). Pure.
import { campusIso } from "../campus/facts/hours/hours.ts";
import { day, type Section } from "./courses.ts";

/** A row of data/seats/<term>.json, as the page gives it: days "2026/03/01", a moment for read; null where it states no number. */
export interface SeatsRow {
  classNbr: string; status: string; seatsLeft: number | null; waitListed: number | null; waitCapacity: number | null;
  reserved: { number: string; from: string; to: string; seats: string; description: string }[]; read: string;
}
/** status: the class search's on that day too, so a row never mixes two days. left and waitCapacity are null for classes
 *  taught together, which share them. read: the campus day. */
export interface Seats {
  status: string; left: number | null; waiting: number | null; waitCapacity: number | null;
  reserved?: { from: string; to: string; seats: number; description: string }[]; read: string;
}

const dashed = (d: string) => d.replaceAll("/", "-");
export const seatsOf = (r: SeatsRow): Seats => ({
  status: r.status, left: r.seatsLeft, waiting: r.waitListed, waitCapacity: r.waitCapacity,
  ...(r.reserved.length && { reserved: r.reserved.map((x) => ({ from: dashed(x.from), to: dashed(x.to), seats: +x.seats, description: x.description })) }),
  read: campusIso(new Date(r.read)).slice(0, 10),
});

/** The day a term's wait lists are cleared, as the registrar prints it (`other` in data/academic_dates.json); undefined when it gives none. */
export const clearedOn = (other: { from: string | null; text: string; term: string }[], term: string) =>
  other.find((o) => o.term === term && /waitlists cleared/i.test(o.text))?.from ?? undefined;
/** Whether the wait lists read are gone by `today`. The registrar gives no hour, so a read on the day itself counts as before. */
export const waitsGone = (read: string, cleared: string | undefined, today: string) => !!cleared && read <= cleared && cleared <= today;

/** The day a course's seats were read: one for all its sections, as a subject is read at once. */
export const seatsRead = (sections: Section[]) => sections.find((s) => s.seats)?.seats!.read;
/** How old a schedule is, in a sentence. times: the day its times were read, when that is long ago. Seats change within days, so their day always shows. */
export const asOf = (times: string | undefined, seats: string | undefined) =>
  !times && !seats ? ""
    : `${!seats ? `Times and seats from ${day(times!)}` : `${times ? `Times from ${day(times)}, seats` : "Seats"} and waitlists from ${day(seats)}`}; they may have changed. `;

const count =(n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;
/** The lines under a section's times: seats left and how many wait, then each reservation in force on `today`. */
export function seatLines(s: Seats, cleared: string | undefined, today: string): string[] {
  const { status, left, waiting, waitCapacity: room } = s;
  // a full or closed class can list a free seat (it goes to those waiting), which would read as one to take
  const free = status === "Open" && left ? `${count(left, "seat")} left` : "";
  // more can wait than the list now holds, so "of" only while it fits; an empty list matters only once the class is full
  const queue = waiting == null || waitsGone(s.read, cleared, today) || !(waiting || (room && status !== "Open")) ? ""
    : room && waiting <= room ? `${waiting} of ${room} waiting` : `${waiting} waiting`;
  return [
    [free, queue].filter(Boolean).join(" · "),
    ...(s.reserved ?? []).filter((r) => r.from <= today && today <= r.to).map((r) => `${count(r.seats, "seat")} reserved until ${day(r.to)}: ${r.description}`),
  ].filter(Boolean);
}
