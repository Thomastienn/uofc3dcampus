// Where the walker is on campus: the buildings that lie around them, which one they face, and when to say they arrived somewhere.
import type { CollisionWorld } from "./collision";
import type { Label } from "./minimap";
import type { Point } from "./motion";
import { buildingAt, isHall, halls } from "./places.ts";

/** Something people steer by. `tag`: what the small map calls it. */
export interface Landmark extends Point { id: string; tag: string; w: number; d: number }
/** One of them seen from a point: metres to its nearest side, and the unit vector there. */
export type Seen = Landmark & { metres: number; ux: number; uz: number };

/** m: how far a neighbour is still worth a tag, and how far ahead a building is still what one faces. */
const AROUND = 220, AHEAD = 180;
/** Everybody knows these: the nearest one always has a tag. */
const FAMOUS = new Set(["TFDL", "MSC"]);
const SMALL = 700; // m2 of ground: less is a shed or a trailer nobody steers by
const ELSEWHERE = "#253b4a"; // as the signs over the links (indoor/links.ts)

export const landmark = (id: string, [x, z]: readonly number[], [w, d]: readonly number[]): Landmark =>
  ({ id, tag: isHall(id) ? halls[id].name : id, x, z, w, d });

/** The nearest well-known one around `p`, then the nearest others that lie another way, `own` left out. */
export function around(all: Landmark[], p: Point, own: string, most: number): Seen[] {
  const seen = all.filter((l) => l.id !== own && l.w * l.d > SMALL).map((l) => {
    const off = (v: number, mid: number, size: number) => Math.min(Math.max(v, mid - size / 2), mid + size / 2) - v;
    let dx = off(p.x, l.x, l.w), dz = off(p.z, l.z, l.d);
    const metres = Math.hypot(dx, dz);
    dx += (l.x - p.x) / 4, dz += (l.z - p.z) / 4; // its nearest side, leaning to its middle
    const n = Math.hypot(dx, dz) || 1;
    return { ...l, metres, ux: dx / n, uz: dz / n };
  }).sort((a, b) => a.metres - b.metres);
  const known = seen.find((s) => FAMOUS.has(s.id)), taken = known ? [known] : [];
  for (const s of seen.filter((s) => s.metres < AROUND))
    if (taken.length < most && !taken.some((t) => t.ux * s.ux + t.uz * s.uz > Math.SQRT1_2)) taken.push(s);
  return taken;
}

/** At the edges of the small map (codes alone on a phone's): the tags of what lies beyond them, each pointing its way, and at the bottom the building walked. */
export function compass(label: Label, { width, height }: { width: number; height: number }, seen: Seen[], names: string[], color: string) {
  for (const name of names) if (label(name, { x: 0, z: height }, { chip: "plain", fill: color, hold: true, fit: width - 48 })) break;
  for (const { id, tag, ux: x, uz: z } of seen) {
    const t = Math.min(width / 2 / Math.abs(x || 1e-6), height / 2 / Math.abs(z || 1e-6));
    for (const slip of [0, 20, -20, 40, -40, 60, -60, 90, -90]) // along the edge, past what is there
      if (label(width < 145 && isHall(id) ? id : tag, { x: width / 2 + x * t - z * slip, z: height / 2 + z * t + x * slip }, { chip: "plain", fill: ELSEWHERE, hold: true, toward: { x, z } })) break;
  }
}

/** The first other building ahead of who stands at `p` looking along `yaw`, straight on or a few degrees aside. */
export function facing(grid: CollisionWorld["grid"], own: string, p: Point, yaw: number): string | undefined {
  for (const aside of [0, 0.1, -0.1]) for (let r = 1; r < AHEAD; r += 1) {
    const code = buildingAt(grid, { x: p.x - Math.sin(yaw + aside) * r, z: p.z - Math.cos(yaw + aside) * r });
    if (code === undefined) break;
    if (code && code !== own) return code;
  }
}

const AGAIN = 30_000; // ms
/** Whether to announce a floor the walker is on now: not one announced or left a moment ago, as when stepping back over a threshold. */
export function arrivals() {
  const last = new Map<string, number>();
  let on: string | null = null;
  return (floor: string | null, now: number) => {
    if (floor === on) return false;
    if (on) last.set(on, now);
    on = floor;
    const fresh = !!floor && now - (last.get(floor) ?? -Infinity) > AGAIN;
    if (floor) last.set(floor, now);
    return fresh;
  };
}
