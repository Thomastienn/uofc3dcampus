// Guessed details on the buildings: what hangs at their doors and on plain walls, and what stands on flat roofs. Pure.
import type { Point } from "../../../../../schema/floorplan";
import { hash } from "../instancing/variants.ts";
import type { DetailKind, Spot } from "./kinds.ts";
import { BOX, type Space } from "./space.ts";
import type { Wall } from "./walls.ts";

/** What hangs on a wall: how wide it is, how low and high it reaches from its `up`, and its `up` (m). */
const HUNG: Partial<Record<DetailKind, { w: number; h: number; up: number }>> = {
  wall_light: { w: 0.4, h: 0.25, up: 2.4 },
  hose_bib: { w: 0.2, h: 0.2, up: 0.5 }, wall_vent: { w: 0.7, h: 0.5, up: 2.5 }, downspout: { w: 0.3, h: 3.2, up: 0 },
  meter_box: { w: 0.4, h: 0.9, up: 1.2 }, gas_meter: { w: 0.9, h: 1.05, up: 0 },
};
const DEEP = 0.45; // m: what reaches the ground stands that far out of its wall at most
export type Fits = (p: Point, n: Point, w: number, y0: number, y1: number) => boolean;

/** The compass bearing a wall looks out at. */
export const bearing = ([x, z]: Point) => (Math.atan2(x, -z) * 180 / Math.PI + 360) % 360;
const along = ([x, z]: Point, n: Point, s: number, out = 0): Point => [x - s * n[1] + out * n[0], z + s * n[0] + out * n[1]];

export function onWalls(g: Space, walls: Wall[], fits: Fits): Spot[] {
  const out: Spot[] = [];
  /** Hangs a kind on the wall at p if it fits there and nothing hangs beside it. */
  const hang = (kind: DetailKind, p: Point, n: Point, up = HUNG[kind]!.up) => {
    const { w, h } = HUNG[kind]!;
    if (out.some((o) => Math.hypot(o.at[0] - p[0], o.at[1] - p[1]) < (w + (HUNG[o.kind]?.w ?? 0)) / 2 + 0.25)) return false;
    if (kind === "downspout" && out.some((o) => o.kind === kind && Math.hypot(o.at[0] - p[0], o.at[1] - p[1]) < 4)) return false; // one at a corner
    if (!fits(p, n, w + 0.1, Math.max(0.15, up - 0.05), up + h + 0.05)) return false;
    if (!up) { // stands at the foot: not in a walker's line, nor on a road
      const [x, z] = along(p, n, 0, DEEP / 2);
      if (g.road(x, z) < DEEP || g.path(x, z) < DEEP || g.taken(x, z, DEEP / 2)) return false;
      g.put(x, z, DEEP / 2);
    }
    out.push({ kind, at: p, dir: bearing(n), ...(up && { up }) });
    return true;
  };
  /** Sets a kind down `far` m before the wall, where it is clear for r m round and as wide as it is. */
  const lean = (kind: DetailKind, p: Point, n: Point, far: number, w: number) => {
    const [x, z] = along(p, n, 0, far);
    if (!fits(p, n, w, 0.2, 0.5) || g.road(x, z) < 1 || g.path(x, z) < far || g.taken(x, z, w / 2)) return;
    g.put(x, z, w / 2);
    out.push({ kind, at: [x, z], dir: bearing(n) });
  };
  for (const { at, n } of g.doors) {
    if (!n) continue;
    const u = (k: number) => hash(at[0], at[1], k), side = u(1) < 0.5 ? 1 : -1;
    /** The first of the places beside the door where it fits. */
    const beside = (kind: DetailKind, off: number[], up?: number) => off.some((s) => hang(kind, along(at, n, s * side), n, up));
    beside("wall_light", [1.4, -1.4, 1.9, -1.9, 2.5, -2.5, 3.2, -3.2]) || [2.8, 3.3, 3.8].some((up) => beside("wall_light", [0], up));
  }
  for (const { a, b, n, tile } of walls) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (k: number) => hash(a[0] + b[0], a[1] + b[1], k);
    if (!tile || long < 3) continue;
    const at = (s: number): Point => [a[0] + ((b[0] - a[0]) * s) / long, a[1] + ((b[1] - a[1]) * s) / long], quiet = (p: Point, far: number) => g.door(...p, far) >= far;
    // rain pipes near the corners of a wall, not at each
    for (const [k, s] of [0.35, long - 0.35].entries()) if (u(k) < 0.45 && quiet(at(s), 3)) hang("downspout", at(s), n);
    // groups with gaps: services on walls away from the doors, vents anywhere quiet
    for (let s = 2 + 10 * u(3), k = 4; s < long - 1; s += 7 + 14 * hash(s, long, 1), k++) {
      const p = at(s), pick = u(k), go = (d: number): Point => at(Math.min(long - 0.3, s + d));
      if (pick < 0.3 && quiet(p, 7)) {
        const gas = hash(...p, 5) < 0.6 && !out.some((o) => o.kind === "gas_meter" && Math.hypot(o.at[0] - p[0], o.at[1] - p[1]) < 40) && hang("gas_meter", p, n);
        if (hang("meter_box", go(gas ? 1.3 : 0), n) && hash(...p, 6) < 0.4) hang("meter_box", go(gas ? 1.9 : 0.6), n);
        if (hash(...p, 7) < 0.5 && hang("hose_bib", go(2.9), n) && hash(...p, 10) < 0.5) lean("hose_reel", go(3.6), n, 0.5, 0.6);
      } else if (pick < 0.62 && quiet(p, 3)) {
        const up = 2.4 + Math.round(hash(...p, 8) * 2) * 0.3;
        if (hang("wall_vent", p, n, up) && hash(...p, 9) < 0.45) hang("wall_vent", go(1.1), n, up);
      } else if (pick < 0.75 && quiet(p, 2.5)) hang("hose_bib", p, n);
      else if (pick < 0.85 && quiet(p, 5)) hang("wall_light", p, n, 3);
      else if (pick > 0.9 && quiet(p, 8)) lean("ladder", p, n, 0.15, 3);
    }
  }
  return out;
}

/** x0, x1, z0, z1 of the campus whose roofs were read off the City aerial of Sep 2026 (seen/): what is not there is not on them. */
const READ = [-600, 420, -400, 400];
const GRID = 13; // m between the middles the roofs' groups are thrown round
/** Groups of vents, fans, hatches and pipes on the flat roofs, square to the building. */
export function onRoofs(g: Space, walls: Wall[]): Spot[] {
  const out: Spot[] = [], hatches: Point[] = [];
  const put = (kind: DetailKind, [x, z]: Point, r: number, dir: number, edge = 1) => {
    if (!g.level(x, z, r + edge)) return false;
    g.put(x, z, r);
    out.push({ kind, at: [x, z], dir });
    return true;
  };
  for (let i = BOX[0]; i < BOX[1]; i += GRID) for (let j = BOX[2]; j < BOX[3]; j += GRID) {
    const u = (k: number) => hash(i, j, k), p: Point = [i + GRID * u(1), j + GRID * u(2)];
    if (p[0] > READ[0] && p[0] < READ[1] && p[1] > READ[2] && p[1] < READ[3]) continue;
    if (!g.level(...p, 1.5)) continue;
    let n: Point = [0, 1], best = Infinity; // of the longest wall near
    for (const w of walls) {
      const d = Math.hypot(w.a[0] - p[0], w.a[1] - p[1]) - Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
      if (d < best) (best = d), (n = w.n);
    }
    const dir = bearing(n), go = (s: number, t = 0) => along(p, n, s, t), many = u(3), what = u(4);
    if (what < 0.22) for (let k = 0; k < 1 + many * 2.9; k++) put("roof_fan", go(2.4 * k), 0.7, dir);
    else if (what < 0.5) for (let k = 0; k < 1 + many * 3.5; k++) put("roof_vent", go(1.9 * k * (0.7 + hash(i + k, j) * 0.6), (hash(i, j + k, 5) - 0.5) * 2.4), 0.3, dir);
    else if (what < 0.66) { put("roof_gooseneck", p, 0.6, dir); if (many < 0.4) put("roof_gooseneck", go(1.8), 0.6, dir); }
    else if (what < 0.78) { put("roof_pipes", p, 1.6, dir, 0.4); if (many < 0.5) put("roof_vent", go(2.4, 0.3), 0.3, dir); }
    else if (what < 0.86 && !hatches.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 45)) { if (put("roof_hatch", p, 0.8, dir)) hatches.push(p); }
    else if (what < 0.875) put("roof_dish", p, 1, 180 + 20 * (many - 0.5)); // at a satellite over the equator
  }
  return out;
}
