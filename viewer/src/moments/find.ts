// Which places take moments, how each is written, and the place on the map a written one is. A text from the server is only looked up, never shown.
import { loadRoomFacts, roomFile } from "../campus/facts/facts.ts";
import { findPlace, placeText } from "../camera/placeText.ts";
import { isPlace } from "../map/places/places.ts";
import { paced, type Steps } from "../paced.ts";
import { actions, isSpot, ui, type BuildingRef, type Spot } from "../ui/store.ts";

export type Where = Spot | BuildingRef;
/** Rooms many people use. Offices, rooms people live in and washrooms take none: a few people would be known by them. */
const SHARED = /^(CLAS|LCTR|SMNR|LAB|OPEN AREA|THEATRE|READING ROOM|STUDENT LOUNGE|ART STUDIO|(COMPUTER|MULTIMEDIA|WET|INSTRUCTIONAL) LAB|STUDIO.*)$/;

/** The place as it is sent and kept; null for one that takes no moments, the user's own position (kind "here") first of all.
 *  Of the map's places, only the kinds the Worker knows by name (keep.ts isKnown): it keeps no other text. */
export function keyOf(w: Where): string | null {
  if (!isSpot(w)) return w.id;
  if ("kind" in w) return isPlace(w) && w.kind !== "sport" ? placeText(w) : null;
  return SHARED.test(roomFile?.rooms[`${w.b} ${w.room.toUpperCase()}`]?.type ?? "") ? placeText(w) : null;
}

const known = new Map<string, Where>();
function* look(places: string[], most: number): Steps<Map<string, Where>> {
  const found = new Map<string, Where>();
  for (const place of places) {
    if (found.size === most) break;
    const w = known.get(place) ?? ui.get().buildings.find((b) => b.id === place) ?? findPlace(place, actions.search);
    if (w && keyOf(w) === place) known.set(place, w), found.set(place, w); // a near match is another place
    yield;
  }
  return found;
}
/** The first `most` of the places written so that are on the map: one renamed or gone since takes no other's turn. Once search finds all it
 *  ever will (UIState.allFound). In short turns: each is a search of the whole campus. */
export const find = (places: string[], most: number) => loadRoomFacts().then(() => paced(look(places, most), {}, "moments"));
