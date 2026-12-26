// Which of several places is nearest by the walk, with each walk's ends (a building's: its ways in). It prices walks as the
// route does (nav.ts, the user's Prefs), and touches no route on screen.
import { stateAt } from "../campus/facts/hours/closed";
import { routeClock, wayInHours } from "../campus/facts/hours/spotHours";
import { buildingOf, isSpot, ui, type BuildingRef, type Spot } from "../ui/store";
import { waysIn } from "./graphs";
import { nearest, nearestFew, OUTSIDE_MIN, type navigator, type Place, type Prefs } from "./nav";

const WAYS_IN = 3;
/** Metres a finder cost is at least, per metre in a straight line, on these prefs. */
const least = (outdoor: number) => Math.min(1, 1 + Math.max(outdoor, OUTSIDE_MIN - 1));
const far = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
/** Buildings closed at the route clock. shortcut: at the start, not when each walk gets there; fine for walks of a few minutes */
function closedNow() {
  const at = routeClock();
  return Object.keys(ui.get().facts?.buildings ?? {}).filter((b) => stateAt(wayInHours(b), at).state === "closed");
}

/** `navPlace`: where the finder starts or ends for a spot; null for a room not loaded. `anyDay`: the Prefs of walks on a day not known,
 *  when no building counts as closed; without it they are the user's, now. */
export function placeWalks(campusFinder: () => Promise<ReturnType<typeof navigator>>, navPlace: (s: Spot) => Place | null, anyDay?: Prefs) {
  const now = () => ({ prefs: anyDay ?? ui.get().prefs, shut: anyDay ? [] : closedNow() });
  /** Where a walk to or from s may end, each with its place for the finder: a building's ways in (its own, or for a
   *  place known only to be `within` one), else s itself. */
  async function endsOf(s: Spot | BuildingRef): Promise<{ end: Spot; at: Place }[]> {
    const b = !isSpot(s) ? s : "kind" in s && s.within ? { id: s.within, name: s.name } : null;
    const ins = b ? await waysIn(b).catch(() => []) : []; // a building with no graph: the place's own spot
    return (ins.length || !isSpot(s) ? ins : [s]).flatMap((end) => { const at = navPlace(end); return at ? [{ end, at }] : []; });
  }
  /** `spots` by the walk from each to `other` (`back`: from `other` to each) on the user's Prefs, nearest first (nav.ts
   *  nearest); `n`: only the n nearest (nav.ts nearestFew). `own` and `end`: where the walk meets the spot and `other`. */
  async function walks<T extends Spot>(spots: T[], other: Spot | BuildingRef, back: boolean, n?: number) {
    const [ends, find, own] = await Promise.all([endsOf(other), campusFinder(), Promise.all(spots.map(endsOf))]), { prefs, shut } = now();
    const mine = new Map(spots.map((s, i) => [s, own[i]])), all = new Set(shut);
    // shortcut: only the WAYS_IN ways in nearest in a straight line are walked (a search each), which can miss the best door by some
    // tens of metres: fine to rank a list by; a route's own ends come from ends() below, which walks them all
    const near = (es: typeof ends, p: Place) => (es.length > WAYS_IN ? [...es].sort((a, b) => far(a.at, p) - far(b.at, p)).slice(0, WAYS_IN) : es);
    const walk = (s: T) => {
      let best: (NonNullable<ReturnType<typeof find>> & { own: Spot; end: Spot }) | null = null;
      const m = mine.get(s)!, own = buildingOf(s);
      // the spot's own building is the way in, not one to go round: else a spot in a closed building ranks last by CLOSED alone
      const closed = own && all.has(own) ? new Set(shut.filter((b) => b !== own)) : all;
      for (const a of ends.length ? near(m, ends[0].at) : []) for (const b of near(ends, a.at)) {
        const w = back ? find(b.at, a.at, prefs, undefined, undefined, closed) : find(a.at, b.at, prefs, undefined, undefined, closed);
        if (w && (!best || w.cost < best.cost)) best = { ...w, own: a.end, end: b.end };
      }
      return best;
    };
    if (n === undefined) return nearest(spots, walk);
    const line = (s: T) => Math.min(Infinity, ...mine.get(s)!.flatMap((a) => ends.map((b) => far(a.at, b.at))));
    return nearestFew(spots, line, walk, n, least(prefs.outdoor));
  }

  /** The least walk from a to b, a building's by whichever way in makes it so; `miss`: 0 when a has no place to start from, else 1. */
  async function leg(a: Spot | BuildingRef, b: Spot | BuildingRef): Promise<{ from: Spot; to: Spot } | { miss: 0 | 1 }> {
    const [as, bs, find] = await Promise.all([endsOf(a), endsOf(b), campusFinder()]), { prefs, shut } = now();
    if (!as.length || !bs.length) return { miss: as.length ? 1 : 0 };
    await new Promise((r) => setTimeout(r)); // some tens of walks to find: what the panel says while it waits shows first
    const own = [a, b].map((s) => (isSpot(s) ? buildingOf(s) : s.id)), closed = new Set(shut.filter((id) => !own.includes(id)));
    type Pair = [(typeof as)[number], (typeof bs)[number]];
    const line = ([x, y]: Pair) => far(x.at, y.at), walk = ([x, y]: Pair) => find(x.at, y.at, prefs, undefined, undefined, closed);
    const best = (ps: Pair[]) => nearestFew(ps, line, walk, 1, least(prefs.outdoor), Infinity)[0]?.place;
    const all = as.flatMap((x) => bs.map((y): Pair => [x, y]));
    let got: Pair | undefined;
    // shortcut: between two buildings the best way into b from a's door nearest it, then the best door of a to there: over 80 pairs it
    // missed the best two doors twice, by 46 m at most, at a quarter of the walks; try all pairs once the finder takes several ends at once
    if (as.length > 1 && bs.length > 1) {
      const first = best(bs.map((y): Pair => [all.reduce((p, q) => (line(q) < line(p) ? q : p))[0], y]));
      got = first && best(as.map((x): Pair => [x, first[1]]));
    }
    got ??= best(all);
    return got ? { from: got[0].end, to: got[1].end } : { miss: 1 };
  }

  return {
    endsOf,
    /** Where a trip starts and stops (ui/actions.ts ends). Each stop is met from the one before; the start's door is the one for the first stop. */
    async ends(from: Spot | BuildingRef, stops: (Spot | BuildingRef)[]): Promise<{ from: Spot; stops: Spot[] } | { miss: number }> {
      const out: Spot[] = [];
      for (const [i, to] of stops.entries()) {
        const at = out.at(-1) ?? from, l = isSpot(at) && isSpot(to) ? { from: at, to } : await leg(at, to);
        if ("miss" in l) return { miss: i + l.miss };
        out.push(...(i ? [l.to] : [l.from, l.to]));
      }
      return { from: out[0], stops: out.slice(1) };
    },
    /** `from` by the walk from each to `to` on the user's Prefs, nearest first (nav.ts nearest); [] for a room not loaded. */
    walksTo: <T extends Spot>(from: T[], to: Spot | BuildingRef) => walks(from, to, false),
    /** The `n` of `to` nearest by the walk from `from` to each on the user's Prefs; `start` and `end`: where that walk starts and ends. */
    walksFrom: async <T extends Spot>(from: Spot | BuildingRef, to: T[], n: number) =>
      (await walks(to, from, true, n)).map(({ place, walk }) => ({ place, walk: { ...walk, start: walk.end, end: walk.own } })),
  };
}
