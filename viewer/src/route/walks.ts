// Which of several places is nearest by the walk, with each walk's ends (a building's: its ways in). It prices walks as the
// route does (nav.ts, the user's Prefs), and touches no route on screen.
import { stateAt } from "../campus/facts/hours/closed";
import { hoursOf, routeClock } from "../campus/facts/hours/spotHours";
import { buildingOf, ui, type Building, type Spot } from "../ui/store";
import { waysIn } from "./graphs";
import { nearest, nearestFew, OUTSIDE_MIN, type navigator, type Place } from "./nav";

const WAYS_IN = 3;

/** `navPlace`: where the finder starts or ends for a spot; null for a room not loaded. */
export function placeWalks(campusFinder: () => Promise<ReturnType<typeof navigator>>, navPlace: (s: Spot) => Place | null) {
  /** Where a walk to or from s may end, each with its place for the finder: a building's ways in (a Building, or a place
   *  known only to be `within` one), else s itself. */
  async function endsOf(s: Spot | Building): Promise<{ end: Spot; at: Place }[]> {
    const b = "floors" in s ? s : "kind" in s && s.within ? { id: s.within, name: s.name } : null;
    const ins = b ? await waysIn(b).catch(() => []) : []; // a building with no graph: the place's own spot
    return (ins.length || "floors" in s ? ins : [s]).flatMap((end) => { const at = navPlace(end); return at ? [{ end, at }] : []; });
  }
  /** `spots` by the walk from each to `other` (`back`: from `other` to each) on the user's Prefs, nearest first (nav.ts
   *  nearest); `n`: only the n nearest (nav.ts nearestFew). `own` and `end`: where the walk meets the spot and `other`. */
  async function walks<T extends Spot>(spots: T[], other: Spot | Building, back: boolean, n?: number) {
    const [ends, find, own] = await Promise.all([endsOf(other), campusFinder(), Promise.all(spots.map(endsOf))]), { prefs } = ui.get();
    const mine = new Map(spots.map((s, i) => [s, own[i]])), far = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
    // shortcut: buildings closed at the start, not when each walk gets there; fine for walks of a few minutes
    const at = routeClock(), closedNow = new Set(Object.keys(ui.get().facts?.buildings ?? {}).filter((b) => stateAt(hoursOf(b), at).state === "closed"));
    // shortcut: only the WAYS_IN ways in nearest in a straight line are walked (a search each); walk them all if a building's best door is ever missed
    const near = (es: typeof ends, p: Place) => (es.length > WAYS_IN ? [...es].sort((a, b) => far(a.at, p) - far(b.at, p)).slice(0, WAYS_IN) : es);
    const walk = (s: T) => {
      let best: (NonNullable<ReturnType<typeof find>> & { own: Spot; end: Spot }) | null = null;
      const m = mine.get(s)!, own = buildingOf(s);
      // the spot's own building is the way in, not one to go round: else a spot in a closed building ranks last by CLOSED alone
      const closed = own && closedNow.has(own) ? new Set([...closedNow].filter((b) => b !== own)) : closedNow;
      for (const a of ends.length ? near(m, ends[0].at) : []) for (const b of near(ends, a.at)) {
        const w = back ? find(b.at, a.at, prefs, undefined, undefined, closed) : find(a.at, b.at, prefs, undefined, undefined, closed);
        if (w && (!best || w.cost < best.cost)) best = { ...w, own: a.end, end: b.end };
      }
      return best;
    };
    if (n === undefined) return nearest(spots, walk);
    const line = (s: T) => Math.min(Infinity, ...mine.get(s)!.flatMap((a) => ends.map((b) => far(a.at, b.at))));
    return nearestFew(spots, line, walk, n, Math.min(1, 1 + Math.max(prefs.outdoor, OUTSIDE_MIN - 1)));
  }

  return {
    /** `from` by the walk from each to `to` on the user's Prefs, nearest first (nav.ts nearest); [] for a room not loaded. */
    walksTo: <T extends Spot>(from: T[], to: Spot | Building) => walks(from, to, false),
    /** The `n` of `to` nearest by the walk from `from` to each on the user's Prefs; `start` and `end`: where that walk starts and ends. */
    walksFrom: async <T extends Spot>(from: Spot | Building, to: T[], n: number) =>
      (await walks(to, from, true, n)).map(({ place, walk }) => ({ place, walk: { ...walk, start: walk.end, end: walk.own } })),
  };
}
