// The starts Directions offers before anything is typed: places used lately (recent.ts), then the train station, the bus stop and
// the buildings nearest the destination in a straight line. Only places search lists.
import type { CampusScene } from "../../campus/scene";
import { siteOf } from "../../campus/sites.ts";
import { away } from "../../map/places/amenities.ts";
import type { campusSearch } from "../../search.ts";
import { buildingOf, hitKey, isSpot, type BuildingRef, type Hit, type Spot } from "../../ui/store.ts";
import { waysIn } from "../graphs.ts";
import { readRecent } from "./recent.ts";

const RECENT = 3;
/** Buildings fill the list up to this many rows. */
const ROWS = 4;
/** How far off a station or bus stop, and a building, is still offered. */
const RIDE_M = 1000, BUILDING_M = 300;
/** How long the list waits for the nav graphs, which say whether a building can be walked out of: later they would push rows under a finger. */
const WAIT_MS = 1000;

export function startRows(campus: CampusScene, search: Pick<ReturnType<typeof campusSearch>, "search" | "ofKind">, recent = () => readRecent(), ways = waysIn) {
  function point(s: Spot | BuildingRef): [number, number] | null {
    if (!isSpot(s)) return [...campus.buildings()].find((b) => b.id === s.id)?.entry.center ?? null;
    if ("kind" in s) return [s.x, s.z];
    const r = campus.resolve(s);
    return r && [r[2][1], r[2][2]];
  }
  /** The starts to offer for a route to `to`, best first; none of them `to` or the building it is in. */
  return async (to: Spot | BuildingRef): Promise<Hit[]> => {
    const at = point(to), own = isSpot(to) ? buildingOf(to) : to.id, rows: Hit[] = [], seen = new Set([hitKey(to)]);
    const add = (h?: Hit) => { if (h && !seen.has(hitKey(h))) seen.add(hitKey(h)), rows.push(h); };
    for (const r of recent()) if (rows.length < RECENT) add(search.search(r.name).find((h) => hitKey(h) === r.key || hitKey(h).startsWith(`${r.key}/`)) /* saved before keys had a spotId */);
    if (!at) return rows;
    const near = <T>(xs: T[], xz: (x: T) => [number, number], max: number) => xs.map((x) => ({ x, m: Math.hypot(xz(x)[0] - at[0], xz(x)[1] - at[1]) }))
      .filter(({ m }) => m <= max).sort((a, b) => a.m - b.m);
    const places = (kind: "station" | "stop") => search.ofKind([kind]).flatMap((s) => ("kind" in s ? [s] : []));
    // a stop with no routes in its line may have no bus any more
    for (const ps of [places("station"), places("stop").filter((p) => p.sub.includes("Route"))]) {
      const [p] = near(ps, (x) => [x.x, x.z], RIDE_M);
      if (p) add({ ...p.x, sub: p.x.sub + away(p.m) });
    }
    if (rows.length >= ROWS) return rows;
    const bs = near([...campus.buildings()].filter((b) => b.id !== own), (b) => b.entry.center, BUILDING_M).slice(0, ROWS);
    const open = await Promise.race([Promise.all(bs.map(({ x }) => ways(x).then((w) => w.length > 0, () => false))),
      new Promise<boolean[]>((done) => setTimeout(done, WAIT_MS, []))]);
    for (const [i, { x, m }] of bs.entries())
      if (open[i] && rows.length < ROWS) add({ id: x.id, name: x.name, sub: [x.id, siteOf(x.id)].filter(Boolean).join(" · ") + away(m) });
    return rows;
  };
}
