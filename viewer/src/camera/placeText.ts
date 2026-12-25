// A place written in a link and found again (link.ts): six cafés have one name and an elevator one spot on every floor, so a name alone
// opens another. Pure, so it can be tested.
import type { Actions } from "../ui/actions.ts";
import { spotName, ui, type Hit, type Spot } from "../ui/store.ts";

/** A room, or a place's name with its spot in whole metres and its floor. pages/share.ts reads it too. */
export function placeText(s: Spot): string {
  if (!("kind" in s) || (s.kind === "entrance" && ui.get().buildings.some((b) => b.name === s.name))) return spotName(s); // a building's door is the building
  return `${s.name} @${[Math.round(s.x), Math.round(s.z), s.floorId].filter((x) => x !== undefined).join()}`;
}
/** The spot and floor at the end of placeText. */
export const SPOT = / @(-?\d+),(-?\d+)(?:,(.+))?$/;
/** Metres a match on another floor than the link's counts as farther: a café that moved up is still that one, not its namesake across campus. */
const OTHER_FLOOR = 50;

/** placeText as search finds it: the match nearest the spot and floor it names, else (typed, or a link from before spots were in it) the
 *  first; undefined when nothing matches. end: an end of a route, so a place known only to be in a building is the door the spot is at. */
export function findPlace(text: string, search: Actions["search"], end = false): Hit | undefined {
  const at = SPOT.exec(text), name = text.replace(SPOT, "");
  if (!at) return search(text)[0];
  /** 0 within the metre lost to rounding: a car park and its help phone are 6 cm apart, and search puts the better name first. */
  const apart = (h: Hit) => {
    const d = "kind" in h ? Math.hypot(h.x - +at[1], h.z - +at[2]) : Infinity;
    return d > 1 ? d : 0;
  };
  /** The link's spot is not its own but a door of the building it is known to be in. */
  const inside = (h: Hit) => "kind" in h && !!h.within && apart(h) > 0 && !!at[3]?.startsWith(`${h.within}/`);
  const far = (h: Hit) => (inside(h) ? 1 : apart(h) + (at[3] && "kind" in h && h.floorId !== at[3] ? OTHER_FLOOR : 0));
  // all that match as well as the first: a list cut at 50 may not hold this one of 350 benches; the cut list too, for a name another fits better
  // and on its floor: an elevator is listed once, on the floor asked for
  const level = at[3]?.split("/F")[1];
  const hit = [...(level ? search(`${name} floor ${level}`, true, true) : []), ...search(name, true, true), ...search(name, true)].reduce<Hit | undefined>((a, b) => (!a || far(b) < far(a) ? b : a), undefined);
  return end && hit && inside(hit) ? { kind: "entrance", name, sub: "Way in", x: +at[1], z: +at[2], floorId: at[3] } : hit;
}
