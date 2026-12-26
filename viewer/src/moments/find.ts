// Which places take moments, how each is written, and the place on the map a written one is. A text from the server is only looked up, never shown.
import { roomFile } from "../campus/facts/facts.ts";
import { findPlace, placeText } from "../camera/placeText.ts";
import { paced, type Steps } from "../paced.ts";
import { actions, isSpot, ui, type BuildingRef, type PoiRef, type Spot } from "../ui/store.ts";

export type Where = Spot | BuildingRef;
/** here: the user's own position, which must never go out. The others are no place of their own. */
const NEVER: PoiRef["kind"][] = ["here", "entrance", "closed", "count"];
/** Rooms many people use. Offices, homes and washrooms take none: a few people would be known by them. */
const SHARED = /^(CLAS|LCTR|SMNR|LAB|OPEN AREA|THEATRE|READING ROOM|STUDENT LOUNGE|ART STUDIO|(COMPUTER|MULTIMEDIA|WET|INSTRUCTIONAL) LAB|STUDIO.*)$/;

/** The place as it is sent and kept; null for one that takes no moments. */
export function keyOf(w: Where): string | null {
  if (!isSpot(w)) return w.id;
  if ("kind" in w) return NEVER.includes(w.kind) ? null : placeText(w);
  return SHARED.test(roomFile?.rooms[`${w.b} ${w.room.toUpperCase()}`]?.type ?? "") ? placeText(w) : null;
}

const known = new Map<string, Where>();
function* look(places: string[]): Steps<void> {
  for (const place of places) {
    if (known.has(place)) continue;
    const w = ui.get().buildings.find((b) => b.id === place) ?? findPlace(place, actions.search);
    if (w && keyOf(w) === place) known.set(place, w); // a near match is another place
    yield;
  }
}
/** The places written so, once search finds all it ever will (UIState.allFound). In short turns: each is a search of the whole campus. */
export async function find(places: string[]): Promise<Map<string, Where>> {
  await paced(look(places), {}, "moments");
  return new Map(places.flatMap((p) => (known.has(p) ? [[p, known.get(p)!]] : [])));
}
