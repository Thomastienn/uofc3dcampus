// Which floors a walker may be on or see soon: behind the doors and links near them, and up and down the nearest stairs. Pure.
import type { Door } from "../doors";
import type { Point } from "../motion";
import { inBox, type Well } from "../stairs/wells.ts";

type Stairs = { up: Well[]; down: Well[] };
/** Metres to a door at which the floor behind it is made ready, and let go again, and how many at once. Indoors far enough that a
 * link is open before it is seen: a floor takes a second or two. */
const INDOORS = { load: 60, free: 75, most: 3 }, OUTDOORS = { load: 30, free: 45, most: 2 };
/** Metres to a stair at which the floors it leads to are made ready, let go again, and drawn. */
const STAIRS = { load: 16, free: 30, seen: 7 };
const STAY = 8; // m a floor made ready counts as nearer


const near = (d: Door, p: Point, r: number) => Math.abs(d.at.x - p.x) < r && Math.abs(d.at.z - p.z) < r;

/** The floors to keep ready, nearest first. `floor`: the one walked, null outdoors. `has(id)`: it is kept already, and is let go of later than it is asked for. */
export function ahead(floor: { id: string; stairs: Stairs } | null, doors: Door[], p: Point, has: (id: string) => boolean): string[] {
  const { load, free, most } = floor ? INDOORS : OUTDOORS, at = new Map<string, number>();
  const add = (id: string, away: number) => at.set(id, Math.min(away - (has(id) ? STAY : 0), at.get(id) ?? Infinity)); // between two doors, not back and forth
  for (const d of doors) {
    if (!near(d, p, free) || (floor ? !d.to || d.floor !== floor.id : d.to)) continue;
    const id = d.to ?? d.floor, away = Math.hypot(d.at.x - p.x, d.at.z - p.z);
    if (away < (has(id) ? free : load)) add(id, away);
  }
  if (floor) for (const w of [...floor.stairs.up, ...floor.stairs.down]) {
    const id = w.to === floor.id ? w.from : w.to;
    if (inBox(w.prop, p.x, p.z, has(id) ? STAIRS.free : STAIRS.load)) add(id, Math.max(0, Math.hypot(w.prop.x - p.x, w.prop.z - p.z) - 3));
  }
  return [...at].sort((a, b) => a[1] - b[1]).slice(0, most).map(([id]) => id);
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
