// The place a card is of as its notes are kept, and the place on the map a kept one is. A text from the server is only looked up, never shown.
import { loadRoomFacts, roomFile } from "../campus/facts/facts.ts";
import { isPlace } from "../map/places/places.ts";
import { paced, type Steps } from "../paced.ts";
import { actions, isSpot, ui, type BuildingRef, type Spot } from "../ui/store.ts";
import { floorOf, isShared, nameOf, placeKey } from "./text.ts";

export type Where = Spot | BuildingRef;

/** The place as it is sent and kept; null for one that takes no notes, the user's own position (kind "here") first of all.
 *  The Worker has the list of all it may be (pages/share.ts notes) and keeps no other text. */
export function keyOf(w: Where): string | null {
  if (!isSpot(w)) return w.id;
  if ("kind" in w) return isPlace(w) && w.kind !== "sport" ? placeKey(w.name, w.floorId) : null;
  const room = `${w.b} ${w.room.toUpperCase()}`;
  return isShared(roomFile?.rooms[room]?.type) ? room : null;
}

const known = new Map<string, Where>();
/** On its floor first: a list cut at 50 may not hold this one of a name found on many. */
function search(place: string): Where | undefined {
  const name = nameOf(place), level = floorOf(place).split("/F")[1], is = (h: Where) => keyOf(h) === place;
  return (level && actions.search(`${name} floor ${level}`, true, true).find(is)) || actions.search(name, true, true).find(is) || actions.search(name, true).find(is);
}
function* look(places: string[], most: number): Steps<Map<string, Where>> {
  const found = new Map<string, Where>();
  for (const place of places) {
    if (found.size === most) break;
    const w = known.get(place) ?? ui.get().buildings.find((b) => b.id === place) ?? search(place);
    if (w) known.set(place, w), found.set(place, w);
    yield;
  }
  return found;
}
/** The first `most` of the places written so that are on the map: one renamed or gone since takes no other's turn. Once search finds all it
 *  ever will (UIState.allFound). In short turns: each is a search of the whole campus. */
export const find = (places: string[], most: number) => loadRoomFacts().then(() => paced(look(places, most), {}, "notes"));
