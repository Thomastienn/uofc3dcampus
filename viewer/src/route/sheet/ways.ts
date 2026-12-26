// The ways a directions sheet gives: from the CTrain, the nearest car park a visitor may use and the building's door, by the route's own
// prices and steps. A sheet is read on another day, so no building counts as closed and only car parks always open to the public are offered.
import type { NavGraph, NavNode } from "../../../../schema/floorplan";
import type { Triangles } from "../walkthrough/minimap";
import { closedAt } from "../../map/places/closedAreas";
import { lotSpot } from "../../map/places/parking/parking";
import { actions, buildingOf, isSpot, spotName, ui, type BuildingRef, type PoiRef, type Spot } from "../../ui/store";
import { navGraph } from "../graphs";
import { groundSay } from "../ground";
import type { navigator, Place, Prefs } from "../nav";
import { minutes } from "../prefs";
import type { Step } from "../steps";
import type { placeWalks } from "../walks";
import { drawMap, type P, type SheetMap } from "./map";
import { turns, type Turn } from "./words";

/** title: where it starts, minutes: at a normal pace, as the host's own says nothing of a guest's. `line`: where it goes, in world metres. */
export interface Way { from: "station" | "lot" | "door"; title: string; minutes: number; turns: Turn[]; line: P[] }
/** missing: the starts with no way, as the sheet says them. */
export interface Sheet { ways: Way[]; missing: string[]; map: SheetMap | null }

export interface Needs {
  find: ReturnType<typeof navigator>;
  navPlace: (s: Spot) => Place | null;
  prefs: Prefs;
  walks: Pick<ReturnType<typeof placeWalks>, "ends" | "walksTo">;
  /** The path as the map draws it, and its steps to a place of this name (route.ts). */
  told: (nodes: NavNode[], name: string) => Promise<{ path: NavNode[]; steps: Step[]; guess: boolean }>;
  graph: NavGraph;
  triangles: Triangles;
}

const MISSING = { station: "the train", lot: "visitor parking", door: "a door of the building" };
const station = () => actions.search("University station", true).find((h): h is Spot => isSpot(h) && "kind" in h && h.kind === "station");

export async function findSheet(to: Spot | BuildingRef, { find, navPlace, prefs, walks, told, graph, triangles }: Needs): Promise<Sheet> {
  const { parking, buildings } = ui.get(), b = isSpot(to) ? buildingOf(to) : to.id, name = isSpot(to) ? spotName(to) : to.name;
  /** The nearest of the spots to start at, by the walk; one whose way needs no card comes first (nav.ts LOCKED). */
  const nearest = async <T extends Spot>(spots: T[]) => (await walks.walksTo(spots, to))[0]?.place;
  async function way(from: Way["from"], start: Spot | undefined, title: string): Promise<Way | null> {
    const at = start && (await walks.ends(start, [to])), ends = at && !("miss" in at) && [at.from, at.stops[0]].map(navPlace);
    const w = ends && ends[0] && ends[1] && find(ends[0], ends[1], prefs);
    if (!w) return null;
    const { path, steps, guess } = await told(w.nodes, name), note = (text: string): Turn => ({ kind: "note", text });
    return {
      from, title, minutes: minutes(w.meters, "normal", w.seconds), line: path.map((n) => [n.point[0], n.point[1]]),
      turns: [
        ...turns(steps, b, buildings, isSpot(to) && "level" in to ? to.level : undefined),
        ...(w.ground.some((g) => g.kind === "steps") ? [{ kind: "steps" as const, text: "Has stairs outside" }] : []),
        ...(w.locked.length ? [note("Card door: ask your host to meet you there")] : w.unsure.length ? [note("A door may need a card: ask your host")] : []),
        ...(w.emergency.length ? [note("Uses an emergency exit: an alarm may sound")] : []),
        ...(w.areas.length ? [note("Crosses a construction area")] : []),
        ...groundSay(w.ground, prefs.stairs === Infinity).filter((g) => g.kind === "barrier").map((g) => note(g.text)),
        ...(guess ? [note("A door’s place is a guess")] : []),
        ...(w.short ? [note("Ends at the nearest corridor")] : []),
      ],
    };
  }
  /** Lots a driver with no permit may use on any day and hour. */
  const lots = (parking?.lots ?? []).filter((l) => !closedAt(l.x, l.z) && l.kinds.some((k) => k.public === "always" && k.id !== "motorcycle")).map(lotSpot);
  /** The spots just outside the building's doors, its main ones alone where OpenStreetMap says which those are. A building's own sheet ends at a door. */
  const doors = isSpot(to) && b ? (await navGraph(b).catch(() => null))?.nodes.filter((n) => n.kind === "exit" && !n.out) ?? [] : [];
  const mains = doors.filter((n) => n.osm?.entrance === "main");
  const outside = (n: NavNode): PoiRef => ({ kind: "entrance", name: b!, sub: "Outside the door", x: n.point[0], z: n.point[1] });
  const lot = await nearest(lots), door = await nearest((mains.length ? mains : doors).map(outside));
  const all = {
    station: await way("station", station(), "University station"),
    lot: await way("lot", lot, lot ? spotName(lot).replace(/^(?!.*park).*$/i, "$& parking") : ""),
    ...(isSpot(to) && b && { door: await way("door", door, mains.length ? "the main entrance" : "the nearest door") }),
  };
  const ways = Object.values(all).filter((w) => !!w);
  return {
    ways, missing: (Object.keys(all) as Way["from"][]).filter((k) => !all[k]).map((k) => MISSING[k]),
    map: ways.length ? drawMap(ways.map((w) => w.line), name, b, graph, triangles) : null,
  };
}
