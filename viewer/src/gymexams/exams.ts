// Finals in the Kinesiology gyms, for the cards of the four rooms with assigned seats: when the room is booked for exams, and
// where the seating lists go up. The lists name students, so they are not read or shown here: that needs a sign-in, each student seeing only their own (PRODUCT.md). Pure.
import { dayLabel, hhmm } from "../booking/slots.ts";
import { readOn, type FactSource } from "../campus/facts/sources.ts";
import { UTC_OFFSET } from "../events/read.ts";
import type { Spot } from "../ui/store.ts";
import { PAGES, type GymExams } from "./read.ts";

const REGISTRAR = "https://www.ucalgary.ca/registrar/grades-and-exams/exams", READ = "2026-12-17";
export const SEATING = "Finals here have assigned seats. Seating lists go up about an hour before, in the Kinesiology A atrium, its hallway and inside the east entrance, not at this room.";

/** The four rooms by their data/places.json id, to their KNA room number. */
export const PLACES: Record<string, string> = {
  "red-gym-kna": "110", "gold-gym-kna": "109", "auxiliary-studio-kna": "117", "dance-studio-kna": "163",
};

/** The KNA room number of a card's room when finals there have assigned seats; undefined for any other spot. */
export function examRoom(s: Spot): string | undefined {
  if ("kind" in s) return s.placeId && PLACES[s.placeId];
  return s.b === "KNA" && Object.values(PLACES).includes(s.room) ? s.room : undefined;
}

/** A moment as Calgary's "2026-12-17T06:00". */
const wall = (ms: number) => new Date(ms + UTC_OFFSET).toISOString().slice(0, 16);

/** When a room is booked for exams: "until 22:30" while it is, else its next booking, "· Tomorrow 06:00–21:30"; undefined with none listed. */
export function bookedAt(g: GymExams | null, room: string, at: Date): string | undefined {
  const b = g?.bookings.find((x) => x.room === room && x.end > at.getTime());
  if (!b) return undefined;
  const start = wall(b.start), end = hhmm(wall(b.end));
  return b.start <= at.getTime() ? `until ${end}` : `· ${dayLabel(start.slice(0, 10), wall(at.getTime()).slice(0, 10))} ${hhmm(start)}–${end}`;
}

/** The Sources rows of such a card; the schedule's only while the card shows a booking from it. */
export function examSources(g: GymExams | null, room: string, at: Date): FactSource[] {
  const rows: FactSource[] = [{ what: "Exam seating", kind: "fact", source: "University of Calgary Registrar: exams", url: REGISTRAR, date: readOn(READ) }];
  if (g && bookedAt(g, room, at)) rows.push({
    what: "Exam bookings", kind: "fact", source: "UCalgary Active Living: facility schedules", url: PAGES[room === "110" || room === "109" ? 0 : 1],
    date: `${readOn(wall(g.at).slice(0, 10))} ${hhmm(wall(g.at))}`, note: "This is when the room is set aside, not when an exam starts. It does not say which courses write here.",
  });
  return rows;
}
