// Where the small outdoor objects stand: off the roads and walks as drawn, out of the buildings, turned to the way they serve.
// Pure: osmGround.ts bakes it, bake/auditProps.ts checks it.
import type { Point } from "../../../../schema/floorplan";
import { inside } from "../../geometry.ts";
import { DROPPED, STEEL_BOLLARDS } from "./outdoor.ts";
import { MOVED, RESTYLE } from "./furniture.ts";

/** Road or path segment and its half width (m). */
export type Seg = [Point, Point, number];

const closest = ([px, pz]: Point, [[ax, az], [bx, bz]]: Seg): Point => {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return [ax + t * dx, az + t * dz];
};
export const segDist = (p: Point, s: Seg) => { const q = closest(p, s); return Math.hypot(p[0] - q[0], p[1] - q[1]); };

/** The segment nearest p, closer than max, with its closest point; null if none. */
export function nearest(p: Point, segs: Seg[], max: number) {
  let best: { s: Seg; q: Point; d: number } | null = null;
  for (const s of segs) {
    const d = segDist(p, s);
    if (d < max && (!best || d < best.d)) best = { s, q: closest(p, s), d };
  }
  return best;
}

const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;

/** Bus stop pushed off the road onto the kerb (gap m past its edge), turned to face the road; untouched when no road is within max m. */
export function kerb(p: Point, roads: Seg[], max = 30, gap = 1.5) {
  const n = nearest(p, roads, max);
  if (!n) return { x: r1(p[0]), z: r1(p[1]), turn: 0 };
  const [[ax, az], [bx, bz]] = n.s;
  // road -> stop; a stop on the centre line goes to the right of travel (Canada drives on the right)
  let [dx, dz] = n.d > 0.1 ? [p[0] - n.q[0], p[1] - n.q[1]] : [-(bz - az), bx - ax];
  const l = Math.hypot(dx, dz), off = Math.max(n.d, n.s[2] + gap);
  [dx, dz] = [dx / l, dz / l];
  return { x: r1(n.q[0] + dx * off), z: r1(n.q[1] + dz * off), turn: r2(Math.atan2(-dx, -dz)) };
}

/** Width and depth (m) of the kinds too long to place by a spot half a metre square. */
export const SIZE: Record<string, [number, number]> = { bus_shelter: [5.4, 1.8], bike_rack: [3.8, 0.9], dumpster: [2.1, 1.7], dumpster_grey: [2.1, 1.7], rolloff: [5.7, 2.5], util_cabinet: [1.7, 1.4],
  boat_rack: [4.2, 4.6], player_shelter: [4.1, 1.6], bleacher_small: [5.2, 3.2], planter_drum: [3, 3] }; // the drum is round: a square inside it
const GAP = 0.1; // m left beside a thing
const REACH = 4, NUDGE = 1.75; // m: how far a thing may leave its mapped spot; a surveyed post only for a path, as it may well stand on one
const POST = /lamp|signal|^flag/;
const APART = 0.6; // m between two things moved
const SHELTER = "bus_shelter"; // two stops mapped side by side: the second one's shelter moves up to its own length and a half

/** Whether two convex outlines overlap: no edge of either has the other wholly outside it. */
export const overlap = (a: Point[], b: Point[]) => [[a, b], [b, a]].every(([p, q]) => p.every(([x, z], i) => {
  const [ex, ez] = p[(i + 1) % p.length], side = ([u, v]: Point) => (ex - x) * (v - z) - (ez - z) * (u - x), s = Math.sign(side(p[(i + 2) % p.length]));
  return q.some((c) => side(c) * s > 0);
}));
/** Corners of a w by d thing standing at p, turned by turn. */
export const outline = ([x, z]: Point, turn: number, [w, d]: [number, number]): Point[] => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]): Point => [x + (i * w * c + j * d * s) / 2, z + (-i * w * s + j * d * c) / 2]);
};

/** Moves mapped spots clear of the ways and buildings: roads and paths as drawn, `homes` the building outlines. */
export function settler(roads: Seg[], paths: Seg[], homes: Point[][] = []) {
  const spots = new Map<string, Point | null>(), taken: Point[] = [], shelters: Point[][] = [];
  /** The spot nearest p where a `kind` turned by `turn` stands clear of everything, or else of the roads and buildings; p when none
   *  is near; null inside a building with none near (a rack in a parkade), where nothing is drawn. Two things mapped on one spot stay together, bar shelters. */
  return (p: Point, turn: number, kind: string): Point | null => {
    const known = spots.get(p.join());
    if (known !== undefined && kind !== SHELTER) return known;
    const size = SIZE[kind], [w, d] = size ?? [0.5, 0.5], c = Math.cos(turn), s = Math.sin(turn);
    const clear = (q: Point) => kind !== SHELTER || !shelters.some((o) => overlap(outline(q, turn, size), o));
    const reach = clear(p) ? REACH : 1.5 * w, far = reach + w;
    const foot = [-0.5, 0, 0.5].flatMap((i) => [-0.5, 0, 0.5].map((j): Point => [i * w * c + j * d * s, -i * w * s + j * d * c]));
    const near = (ways: Seg[]) => ways.filter((b) => segDist(p, b) < b[2] + far);
    const cars = near(roads), all = [...cars, ...near(paths)];
    const by = homes.filter((h) => inside(p, h) || h.some((a, i) => i && segDist(p, [h[i - 1], a, 0]) < far));
    const free = (q: Point, ways: Seg[]) => clear(q) && foot.every(([x, z]) => {
      const f: Point = [q[0] + x, q[1] + z];
      return ways.every((b) => segDist(f, b) >= b[2] + GAP) && !by.some((h) => inside(f, h));
    });
    const find = (ways: Seg[], reach: number) => {
      for (let r = 0.25; r <= reach; r += 0.25)
        for (let k = 0; k < 24; k++) {
          const q: Point = [p[0] + r * Math.cos(k * Math.PI / 12), p[1] + r * Math.sin(k * Math.PI / 12)];
          if (free(q, ways) && !taken.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < APART)) return q;
        }
      return null;
    };
    /** A street light on a road: straight back, as its arm reaches over the road from its foot. */
    const back = () => {
      for (let r = 0; r <= REACH; r += 0.25) { const q: Point = [p[0] - r * s, p[1] - r * c]; if (free(q, cars)) return q; }
      return null;
    };
    const spot = free(p, all) ? p : (kind.startsWith("road_lamp") && !free(p, cars) ? back() : null)
      ?? find(all, POST.test(kind) ? NUDGE : reach) ?? (free(p, cars) ? p : find(cars, reach)) ?? (by.some((h) => inside(p, h)) ? null : p);
    if (spot) taken.push(spot);
    if (spot && kind === SHELTER) shelters.push(outline(spot, turn, size));
    spots.set(p.join(), spot);
    return spot;
  };
}
export type Settle = ReturnType<typeof settler>;

/** Every copy of a kind (flat x, z, turn) settled. */
export const settleAll = (kind: string, flat: number[], settle: Settle) =>
  Array.from({ length: flat.length / 3 }, (_, i) => flat.slice(3 * i, 3 * i + 3)).flatMap(([x, z, turn]) => {
    const q = settle([x, z], turn, kind);
    return q ? [r1(q[0]), r1(q[1]), turn] : [];
  });

/** Mapped furniture a building model draws in its real layout, as "lat,lon" of data/osm_ground.json:
 *  the Kinesiology bike racks and repair station (models/STR_KNA_BIKES). */
const MODELLED = new Set(["51.0773352,-114.1323016", "51.07735,-114.1323308"]);

/** Kinds that stand in the way on purpose, or lie flat in it. */
const BLOCKS = /^(bollard|stone_block|manhole|catch_basin)/;

/** Street furniture per kind as flat x, z, turn (front = local +z, like stops). A tagged direction is kept as mapped; otherwise it
 *  steps off the nearest path or road and faces it. Then each settles clear of the ways and buildings, bar the BLOCKS. */
export function props(items: { kind: string; at: number[]; dir: number | null }[], ways: Seg[], project: (at: number[]) => Point, settle: Settle): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  const [la0, la1, lo0, lo1] = STEEL_BOLLARDS;
  for (const { kind: k, at, dir } of items) {
    if (MODELLED.has(at.join()) || DROPPED.has(at.join())) continue;
    const kind = RESTYLE[at.join()] ?? (k === "bollard" && at[0] >= la0 && at[0] <= la1 && at[1] >= lo0 && at[1] <= lo1 ? "bollard_steel" : k);
    const p = project(MOVED[at.join()] ?? at);
    const { x, z, turn } = dir !== null ? { x: r1(p[0]), z: r1(p[1]), turn: r2(Math.PI - dir * Math.PI / 180) }
      : k.startsWith("bollard") ? { x: r1(p[0]), z: r1(p[1]), turn: 0 } : kerb(p, ways, 15, 0.6);
    (out[kind] ??= []).push(...(BLOCKS.test(kind) ? [x, z, turn] : settleAll(kind, [x, z, turn], settle)));
  }
  return out;
}
