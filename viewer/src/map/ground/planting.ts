// Where trees stand and what kind they are, put together from LiDAR tops (data/trees.json), OSM trees and tree rows, and a scatter
// in mapped woods. Pure: osmGround.ts bakes it.
import type { Point } from "../../../../schema/floorplan";
import { inside } from "../../geometry.ts";

/** A tree in world metres and its kind ("c" conifer, "b" broadleaf, "" unknown). */
export type Plant = [number, number, string];
/** A LiDAR tree top: x, z, height (m), and a guessed "c" or "b", or a models/_trees kind from a city record. */
export type Top = [number, number, number, string];

/** The kind of what is no tree but a shrub or a piece of hedge (dressing.ts draws it as a crown on the ground). */
export const SHRUB = "shrub";

const STEP = 14; // m between scattered trees in wooded areas
const DUP = 4; // m: an OSM tree this close to a LiDAR top is that tree
const ROW_STEP = 11; // m between trees of a row: the median gap of the LiDAR tops along the rows mapped round the campus
const ON_ROW = 3; // m: a LiDAR top this close to a mapped row belongs to it

/** Deterministic 0..1 noise per grid cell, so rebakes give the same trees. */
export const hash = (i: number, j: number) => ((Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1 + 1) % 1;

/** The kind OSM's leaf_type gives, "" when untagged or mixed. */
export const leafOf = (tags: Record<string, string>) => ({ needleleaved: "c", broadleaved: "b" })[tags.leaf_type ?? ""] ?? "";

/** Jittered grid of tree points inside the rings (even-odd, so holes stay clear). */
export function scatter(rings: Point[][], step = STEP): Plant[] {
  const xs = rings.flat().map((p) => p[0]), zs = rings.flat().map((p) => p[1]);
  const out: Plant[] = [];
  for (let i = Math.floor(Math.min(...xs) / step); i * step < Math.max(...xs); i++)
    for (let j = Math.floor(Math.min(...zs) / step); j * step < Math.max(...zs); j++) {
      const p: Point = [(i + hash(i, j)) * step, (j + hash(j, i)) * step];
      if (rings.filter((r) => inside(p, r)).length % 2) out.push([...p, ""]);
    }
  return out;
}

/** Trees along a mapped row: uneven gaps and a little off the line. How many stand there is a guess. */
export function plantRow(line: Point[], kind: string): Plant[] {
  const out: Plant[] = [];
  let next = 0; // distance into the current segment
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
    for (; next < l; next += ROW_STEP * (0.6 + 0.8 * hash(ax + next, az))) {
      const off = 1.6 * (hash(az + next, ax) - 0.5);
      out.push([ax + ux * next - uz * off, az + uz * next + ux * off, kind]);
    }
    next -= l;
  }
  return out;
}

const BUSH_STEP = 0.75; // m between the bushes of a hedge

/** The bushes of a hedge about h m tall, [x, z, h]: close enough to grow into each other, no two alike. */
export function hedgerow(line: Point[], h: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  let next = BUSH_STEP / 2; // distance into the current segment
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
    for (; next < l; next += BUSH_STEP * (0.8 + 0.4 * hash(ax + next, az))) {
      const off = 0.3 * (hash(az + next, ax) - 0.5);
      out.push([ax + ux * next - uz * off, az + uz * next + ux * off, h * (0.95 + 0.35 * hash(ax - next, az + next))]);
    }
    next -= l;
  }
  return out;
}

/** Distance from p to a polyline. */
export function away([x, z]: Point, line: Point[]) {
  return Math.min(...line.slice(1).map(([bx, bz], i) => {
    const [ax, az] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - t * dx, z - az - t * dz);
  }));
}

/** Trees as flat [x, z, h, kind] (h: LiDAR height in m, 0 unknown; kind: index into kinds, 0 = any): every LiDAR top, OSM trees
 *  with no top within DUP (young or planted since 2020), and guessed ones (woods, rows) only outside the LiDAR's reach. The leaf
 *  type OSM gives a tree or row beats the one guessed from a top's shape, not a city record's species. */
export function mergeTrees(osm: Plant[], guessed: Plant[], lidar: Top[] = [], rows: { line: Point[]; kind: string }[] = []): { trees: number[]; kinds: string[] } {
  const kinds = [""], index = (k: string) => (kinds.includes(k) ? 0 : kinds.push(k), kinds.indexOf(k));
  const key = (x: number, z: number) => `${Math.floor(x / DUP)},${Math.floor(z / DUP)}`;
  const grid = new Map<string, Top[]>();
  const tops = lidar.map((t): Top => [...t]);
  for (const t of tops) (grid.get(key(t[0], t[1])) ?? grid.set(key(t[0], t[1]), []).get(key(t[0], t[1]))!).push(t);
  const guess = (t: Top) => t[3] === "c" || t[3] === "b";
  for (const { line, kind } of rows) if (kind) for (const t of tops) if (guess(t) && away([t[0], t[1]], line) < ON_ROW) t[3] = kind;
  const far = osm.filter(([x, z, kind]) => {
    const near = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => grid.get(key(x + i * DUP, z + j * DUP)) ?? []));
    if (!near.length) return true;
    const off = (t: Top) => Math.hypot(t[0] - x, t[1] - z), t = near.reduce((a, b) => (off(b) < off(a) ? b : a));
    if (kind && guess(t) && off(t) < DUP) t[3] = kind;
    return false;
  });
  // shortcut: the LiDAR's reach is the box round its tops (data/terrain.json's window, which it fills); a ring if that ever changes
  const box = tops.reduce(([a, b, c, d], [x, z]) => [Math.min(a, x), Math.max(b, x), Math.min(c, z), Math.max(d, z)], [Infinity, -Infinity, Infinity, -Infinity]);
  const reach = ([x, z]: Plant) => x >= box[0] && x <= box[1] && z >= box[2] && z <= box[3];
  const rest = [...far, ...guessed.filter((p) => !reach(p))].map(([x, z, kind]): Top => [x, z, 0, kind]);
  return { trees: [...tops, ...rest].flatMap(([x, z, h, k]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10, h, index(k)]), kinds };
}
