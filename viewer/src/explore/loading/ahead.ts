// Which floors a walker may be on or see soon: behind the doors near them, through the links one after another, and up and down the nearest stairs. Pure.
import type { Door } from "../doors";
import type { Point } from "../motion";
import { open } from "../links/passage.ts";
import { inBox, type Well } from "../stairs/wells.ts";

type Stairs = { up: Well[]; down: Well[] };
/** Metres to a door at which the floor behind it is made ready, and let go again, and how many at once. Indoors far enough that a
 * link is open before it is seen: a floor takes a second or two. Six is all that links lead to within 60 m anywhere on the main campus:
 * one left out is a wall across an open way. */
const INDOORS = { load: 60, free: 75, most: 6 }, OUTDOORS = { load: 30, free: 45, most: 2 };
/** Metres to a stair at which the floors it leads to are made ready, let go again, and drawn, and how many at once besides those behind links. */
const STAIRS = { load: 16, free: 30, seen: 7, most: 2 };
const STAY = 8; // m a floor made ready counts as nearer

type Away = Map<string, number>;
const nearest = (at: Away, most: number) => [...at].sort((a, b) => a[1] - b[1]).slice(0, most);

/** Metres to the floors behind the links of `from`, and on through the open ways of those: one looks through several buildings at once. */
function linked(from: string, doors: Door[], p: Point, reach: (id: string) => number): Away {
  const at: Away = new Map(), next = [{ id: from, p, m: 0 }];
  for (const { id, p, m } of next) for (const d of doors) {
    if (d.floor !== id || !d.to || d.to === from) continue;
    const away = m + Math.hypot(d.at.x - p.x, d.at.z - p.z);
    if (away >= Math.min(reach(d.to), at.get(d.to) ?? Infinity)) continue;
    at.set(d.to, away);
    if (open(d)) next.push({ id: d.to, p: d.at, m: away });
  }
  return at;
}

/** The floors to keep ready, nearest first. `floor`: the one walked, null outdoors. `has(id)`: it is kept already, and is let go of later than it is asked for. */
export function ahead(floor: { id: string; stairs: Stairs } | null, doors: Door[], p: Point, has: (id: string) => boolean): string[] {
  const { load, free, most } = floor ? INDOORS : OUTDOORS, reach = (id: string) => (has(id) ? free : load), at: Away = floor ? linked(floor.id, doors, p, reach) : new Map(), climbed: Away = new Map();
  if (!floor) for (const d of doors) {
    const away = Math.hypot(d.at.x - p.x, d.at.z - p.z);
    if (!d.to && away < reach(d.floor)) at.set(d.floor, Math.min(away, at.get(d.floor) ?? Infinity));
  }
  for (const [id, away] of at) if (has(id)) at.set(id, away - STAY); // between two doors, not back and forth
  if (floor) for (const w of [...floor.stairs.up, ...floor.stairs.down]) {
    const id = w.to === floor.id ? w.from : w.to;
    if (inBox(w.prop, p.x, p.z, has(id) ? STAIRS.free : STAIRS.load)) climbed.set(id, Math.min(Math.max(0, Math.hypot(w.prop.x - p.x, w.prop.z - p.z) - 3) - (has(id) ? STAY : 0), climbed.get(id) ?? Infinity));
  }
  return nearest(new Map([...nearest(at, most), ...nearest(climbed, STAIRS.most)]), Infinity).map(([id]) => id);
}

/** The floors the nearest stair up and the nearest one down lead to, when close enough to look up or down it, and how much higher each is.
 * `drawn`: those drawn now, which stay a little longer. */
export function flights({ up, down }: Stairs, p: Point, drawn: ReadonlyMap<string, number>): ReadonlyMap<string, number> {
  const at = new Map<string, number>();
  for (const [list, other, sign] of [[up, "to", 1], [down, "from", -1]] as const) {
    const w = list.map((w) => ({ w, away: Math.hypot(w.prop.x - p.x, w.prop.z - p.z) })).sort((a, b) => a.away - b.away)[0]?.w;
    if (w && inBox(w.prop, p.x, p.z, STAIRS.seen + (drawn.has(w[other]) ? 2 : 0))) at.set(w[other], sign * w.rise);
  }
  return at;
}
