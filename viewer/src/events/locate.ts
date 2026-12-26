// Where on our map an event is: the room, building or named place its words mean (place.ts), looked up in search.
import { words } from "../map/places/query/match";
import { actions, isSpot, ui, type Building, type Spot } from "../ui/store";
import { findRoom, type Where } from "./place";

const spots = (q: string) => actions.search(q, true).filter(isSpot);
export const same = (a: string, b: string) => words(a).join(" ") === words(b).join(" ");

/** The room, building or named place an event is at, as our map has it; null when it does not. noRoom: the room number
 *  given, when only its building is on our plans. */
export function locate(w: Where): { to: Spot | Building; noRoom?: string } | null {
  if (w.kind === "building") {
    for (const n of w.rooms) {
      const room = findRoom(spots, w.b, n);
      if (room) return { to: room };
    }
    const b = ui.get().buildings.find((x) => x.id === w.b);
    return b ? { to: { ...b, floors: [] }, noRoom: w.rooms[0] } : null;
  }
  if (w.kind !== "other") return null;
  // one word ("Commonwealth") may be any place's name
  for (const name of w.names) if (words(name).length > 1) {
    const place = spots(name).find((p) => "kind" in p && same(p.name, name));
    if (place) return { to: place };
  }
  return null;
}
