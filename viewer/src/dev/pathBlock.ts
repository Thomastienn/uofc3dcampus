// Path blocking for bake/auditGround.ts: outdoor walkways that run into a model, i.e. nav-graph edges that cross
// model triangles at a walker's knee and head height above the drawn ground. Pure (no DOM).
import type { P3 } from "./groundAudit.ts";

/** Where segment p-q crosses the triangle at tris[o..o+8] (Moller-Trumbore): t in (0, 1) along p-q, or null. */
export function segTri(p: P3, q: P3, tris: ArrayLike<number>, o = 0): number | null {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const e1 = [tris[o + 3] - tris[o], tris[o + 4] - tris[o + 1], tris[o + 5] - tris[o + 2]];
  const e2 = [tris[o + 6] - tris[o], tris[o + 7] - tris[o + 1], tris[o + 8] - tris[o + 2]];
  const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
  const a = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
  if (Math.abs(a) < 1e-9) return null; // parallel to the triangle's plane
  const s = [p[0] - tris[o], p[1] - tris[o + 1], p[2] - tris[o + 2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / a;
  if (u < 0 || u > 1) return null;
  const c = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
  const v = (d[0] * c[0] + d[1] * c[1] + d[2] * c[2]) / a;
  if (v < 0 || u + v > 1) return null;
  const t = (e2[0] * c[0] + e2[1] * c[1] + e2[2] * c[2]) / a;
  return t > 0 && t < 1 ? t : null;
}

/** Hit classes, the ones a path may cross a model on first: it is mapped inside, over or under a building. */
export const CLASSES = ["indoor", "bridge/elevated", "passage/covered", "steps", "plain", "unclassified"] as const;
export type WayClass = (typeof CLASSES)[number];
const yes = (v?: string) => v !== undefined && v !== "no";

/** Class of an OSM way from its tags. */
export function wayClass(t: Record<string, string>): WayClass {
  if (yes(t.indoor) || t.highway === "corridor") return "indoor";
  if (yes(t.bridge) || Number(t.layer) > 0) return "bridge/elevated";
  if (yes(t.tunnel) || yes(t.covered) || Number(t.layer) < 0) return "passage/covered";
  return t.highway === "steps" ? "steps" : "plain";
}

/** Class of an edge on several ways (a shared node): the first in CLASSES; "unclassified" with no ways. */
export const edgeClass = (ways: Record<string, string>[]) =>
  CLASSES[Math.min(CLASSES.length - 1, ...ways.map((t) => CLASSES.indexOf(wayClass(t))))];

/** ya/yb: node heights off the ground (bridge decks); the edge then runs straight between them, else on the ground. */
export type Edge = { from: string; to: string; a: [number, number]; b: [number, number]; ya?: number; yb?: number };
export type Hit = { from: string; to: string; code: string; at: [number, number]; h: number };

/** Edges that cross a model triangle at `heights` m above `ground`, one hit per edge and model (the lowest height first).
 *  tris: 9 world coordinates per triangle, owner: model code per triangle. Each edge is walked in `step` m pieces that
 *  follow the ground; triangles are looked up in a `cell` m xz grid. */
export function pathHits(tris: ArrayLike<number>, owner: string[], edges: Edge[], ground: (x: number, z: number) => number,
  heights = [1, 2], step = 2, cell = 8) {
  const grid = new Map<string, number[]>(), c = (v: number) => Math.floor(v / cell);
  const cells = (x0: number, z0: number, x1: number, z1: number, f: (k: string) => void) => {
    for (let i = c(x0); i <= c(x1); i++) for (let j = c(z0); j <= c(z1); j++) f(`${i},${j}`);
  };
  for (let t = 0, o = 0; t < owner.length; t++, o += 9) {
    const xs = [tris[o], tris[o + 3], tris[o + 6]], zs = [tris[o + 2], tris[o + 5], tris[o + 8]];
    cells(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (k) => (grid.get(k) ?? grid.set(k, []).get(k)!).push(t));
  }
  const out: Hit[] = [];
  for (const { from, to, a, b, ya, yb } of edges) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), found = new Set<string>();
    for (const h of heights)
      for (let k = 0; k < n; k++) {
        const pt = (f: number): P3 => {
          const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
          const y = ya === undefined && yb === undefined ? ground(x, z) : (ya ?? ground(...a)) * (1 - f) + (yb ?? ground(...b)) * f;
          return [x, y + h, z];
        };
        const p = pt(k / n), q = pt((k + 1) / n), seen = new Set<number>();
        cells(Math.min(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[2], q[2]), (key) => {
          for (const t of grid.get(key) ?? []) {
            if (seen.has(t) || found.has(owner[t])) continue;
            seen.add(t);
            const s = segTri(p, q, tris, 9 * t);
            if (s === null) continue;
            found.add(owner[t]), out.push({ from, to, code: owner[t], at: [p[0] + (q[0] - p[0]) * s, p[2] + (q[2] - p[2]) * s], h });
          }
        });
      }
  }
  return out;
}
