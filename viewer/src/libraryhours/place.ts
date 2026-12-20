// A map place's or building's library hours from what the app holds (live.ts), for the cards and for campus/facts/hours/spotHours.ts openAt.
import type { FactSource } from "../campus/facts/sources.ts";
import { UTC_OFFSET } from "../events/read.ts";
import { libraryHours } from "./live.ts";
import { BUILDINGS, PLACES, under, unit } from "./map.ts";
import { PAGE, type LibraryHours, type Unit } from "./read.ts";
import { unitAt, type UnitState } from "./state.ts";

/** Where hours come from, for the card's Sources: the unit's name as the library has it, and when this was read (ms). */
export interface Live { name: string; at: number }

/** The unit a place (data/places.json id) or building is, with the library's answer; undefined when there is none yet,
 *  or the place is not one of the library's. */
export function libraryOf(h: LibraryHours | null, to: { placeId?: string; building?: string }): { unit: Unit; kids: Unit[]; live: Live } | undefined {
  const u = unit(h, (to.placeId && PLACES[to.placeId]) || (to.building ? BUILDINGS[to.building] : undefined));
  return h && u ? { unit: u, kids: under(h, u.lid), live: { name: u.name, at: h.at } } : undefined;
}

/** A place's or building's state at `at` from the library; undefined when it says nothing then, so the caller keeps what it has. */
export function libraryAt(to: { placeId?: string; building?: string }, at: Date): (UnitState & { live: Live }) | undefined {
  const l = libraryOf(libraryHours.get(), to), s = l && unitAt(l.unit, at);
  return l && s && s.state !== "unknown" ? { ...s, live: l.live } : undefined;
}

/** The Sources row of a card that shows the library's hours: read live, at the time the Worker read them. `note`: how the unit was matched. */
export function liveRow(live: Live, note: string, at = new Date()): FactSource {
  const wall = (ms: number) => new Date(ms + UTC_OFFSET).toISOString().slice(0, 16), iso = wall(live.at), now = wall(at.getTime());
  return {
    what: "Library hours", kind: "fact", source: "UCalgary Libraries: hours", url: PAGE, note,
    date: `read ${iso.slice(0, 10) === now.slice(0, 10) ? "today" : iso.slice(0, 10)} ${iso.slice(11)}`,
  };
}
