// A place written in a link and found again (link.ts): six cafés have one name and an elevator one spot on every floor, so a name alone
// opens another. Pure, so it can be tested.
import type { Actions } from "../ui/actions.ts";
import { spotName, type Hit, type Spot } from "../ui/store.ts";

/** A room, or a place's name with its spot in whole metres and its floor. pages/share.ts reads it too. */
export function placeText(s: Spot): string {
  if (!("kind" in s) || s.kind === "entrance") return spotName(s); // a building's door has the building's name
  return `${s.name} @${[Math.round(s.x), Math.round(s.z), s.floorId].filter((x) => x !== undefined).join()}`;
}
/** The spot and floor at the end of placeText. */
export const SPOT = / @(-?\d+),(-?\d+)(?:,(.+))?$/;
/** Metres a match on another floor than the link's counts as farther: a café that moved up is still that one, not its namesake across campus. */
const OTHER_FLOOR = 50;

/** placeText as search finds it: the match nearest the spot and floor it names, else (typed, or a link from before spots were in it) the
 *  first; undefined when nothing matches. */
export function findPlace(text: string, search: Actions["search"]): Hit | undefined {
  const at = SPOT.exec(text), name = text.replace(SPOT, "");
  if (!at) return search(text)[0];
  const far = (h: Hit) => ("kind" in h ? Math.hypot(h.x - +at[1], h.z - +at[2]) + (at[3] && h.floorId !== at[3] ? OTHER_FLOOR : 0) : Infinity);
  // all that match as well as the first: a list cut at 50 may not hold this one of 350 benches; the cut list too, for a name another fits better
  // and on its floor: an elevator is listed once, on the floor asked for
  const level = at[3]?.split("/F")[1];
  return [...(level ? search(`${name} floor ${level}`, true, true) : []), ...search(name, true, true), ...search(name, true)].reduce<Hit | undefined>((a, b) => (!a || far(b) < far(a) ? b : a), undefined);
}
