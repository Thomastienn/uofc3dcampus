// The outside walls of the building models: where they run, which stretches are plain, and whether a thing fits on one. Pure.
import type { Point } from "../../../../../schema/floorplan";
import { Near, onCampus, type Shells } from "./space.ts";

/** A wall's foot: its ends, which way it looks out, and the material there (0: glass and the like). */
export interface Wall { a: Point; b: Point; n: Point; tile: number }
const CUT = 1.2; // m over the ground the walls are read at
const PROUD = 0.03; // m a face may stand off the wall's and still be its plane

/** The walls cut at chest height: a stretch per triangle. */
export function wallsOf({ tri, tile }: Shells, ground: (x: number, z: number) => number): Wall[] {
  const out: Wall[] = [];
  for (let i = 0; i < tri.length; i += 9) {
    const t = tri.subarray(i, i + 9);
    if (!onCampus(t[0], t[2])) continue;
    const [ux, uy, uz, vx, vy, vz] = [t[3] - t[0], t[4] - t[1], t[5] - t[2], t[6] - t[0], t[7] - t[1], t[8] - t[2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n), f = [0, 3, 6].map((k) => t[k + 1] - ground(t[k], t[k + 2]) - CUT);
    if (Math.abs(n[1]) > 0.05 * l || f.every((h) => h > 0) || f.every((h) => h <= 0)) continue;
    const ends = [0, 1, 2].flatMap((p): Point[] => {
      const q = (p + 1) % 3;
      if (f[p] > 0 === f[q] > 0) return [];
      const k = f[p] / (f[p] - f[q]);
      return [[t[3 * p] + k * (t[3 * q] - t[3 * p]), t[3 * p + 2] + k * (t[3 * q + 2] - t[3 * p + 2])]];
    });
    const h = Math.hypot(n[0], n[2]);
    if (ends.length === 2 && Math.hypot(ends[0][0] - ends[1][0], ends[0][1] - ends[1][1]) > 0.02) out.push({ a: ends[0], b: ends[1], n: [n[0] / h, n[2] / h], tile: tile[i / 9] });
  }
  return out;
}

/** The wall stretches joined where they go on in one plane and material. */
export function runs(walls: Wall[]): Wall[] {
  const planes = new Map<string, { n: Point; tile: number; spans: [number, number][]; off: number }>();
  for (const { a, b, n, tile } of walls) {
    const turn = Math.round(Math.atan2(n[1], n[0]) * 90 / Math.PI), off = a[0] * n[0] + a[1] * n[1], key = `${turn},${Math.round(off * 5)},${tile}`;
    const p = planes.get(key) ?? planes.set(key, { n, tile, spans: [], off }).get(key)!;
    const s = [a, b].map(([x, z]) => -x * p.n[1] + z * p.n[0]).sort((c, d) => c - d) as [number, number];
    p.spans.push(s);
  }
  return [...planes.values()].flatMap(({ n, tile, spans, off }) => {
    const out: [number, number][] = [];
    for (const [s, e] of spans.sort((c, d) => c[0] - d[0])) out.length && s < out.at(-1)![1] + 0.1 ? (out.at(-1)![1] = Math.max(out.at(-1)![1], e)) : out.push([s, e]);
    const at = (s: number): Point => [off * n[0] - s * n[1], off * n[1] + s * n[0]];
    return out.map(([s, e]) => ({ a: at(s), b: at(e), n, tile }));
  });
}

/** Whether a thing w m wide reaching from y0 to y1 m over the ground fits on the wall at p (looking along n): one plain material without glass,
 *  ledge or door under all of it, and nothing in front for three metres (a recess, a passage). */
export function fitter({ tri, tile }: Shells, ground: (x: number, z: number) => number) {
  const by = new Near<number>(2);
  for (let i = 0; i < tri.length; i += 9) {
    const [ax, ay, az, bx, by_, bz, cx, cy, cz] = tri.subarray(i, i + 9);
    if (!onCampus(ax, az) || Math.min(ay, by_, cy) - ground(ax, az) > 9 || Math.hypot(ax - bx, az - bz, ax - cx, az - cz) > 250) continue;
    by.add(Math.min(ax, bx, cx), Math.max(ax, bx, cx), Math.min(az, bz, cz), Math.max(az, bz, cz), i);
  }
  /** The first triangle from o along the level direction d within `far` m, and how far. */
  const cast = (o: [number, number, number], [dx, dz]: Point, far: number) => {
    let best = far, hit = -1;
    const mx = o[0] + (dx * far) / 2, mz = o[2] + (dz * far) / 2;
    for (const i of by.near(mx, mz, far / 2)) {
      const e1 = [tri[i + 3] - tri[i], tri[i + 4] - tri[i + 1], tri[i + 5] - tri[i + 2]], e2 = [tri[i + 6] - tri[i], tri[i + 7] - tri[i + 1], tri[i + 8] - tri[i + 2]];
      const px = -dz * e2[1], py = dz * e2[0] - dx * e2[2], pz = dx * e2[1], det = e1[0] * px + e1[1] * py + e1[2] * pz; // d x e2
      if (Math.abs(det) < 1e-9) continue;
      const s = [o[0] - tri[i], o[1] - tri[i + 1], o[2] - tri[i + 2]], u = (s[0] * px + s[1] * py + s[2] * pz) / det;
      if (u < 0 || u > 1) continue;
      const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (dx * q[0] + dz * q[2]) / det;
      if (v < 0 || u + v > 1) continue;
      const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
      if (t > 1e-4 && t < best) (best = t), (hit = i / 9);
    }
    return hit < 0 ? null : { d: best, tile: tile[hit] };
  };
  return (p: Point, n: Point, w: number, y0: number, y1: number) => {
    const g = ground(p[0] + 0.4 * n[0], p[1] + 0.4 * n[1]), nx = Math.max(1, Math.ceil(w / 0.25)), ny = Math.max(1, Math.ceil((y1 - y0) / 0.25));
    let kind = 0;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const s = (i / nx - 0.5) * w, y = g + y0 + (j / ny) * (y1 - y0), x = p[0] - s * n[1], z = p[1] + s * n[0];
      const h = cast([x + 0.5 * n[0], y, z + 0.5 * n[1]], [-n[0], -n[1]], 0.6);
      if (!h || !h.tile || Math.abs(h.d - 0.5) > PROUD || (kind && h.tile !== kind)) return false;
      kind = h.tile;
    }
    return !cast([p[0] + 0.45 * n[0], g + (y0 + y1) / 2, p[1] + 0.45 * n[1]], n, 3);
  };
}
