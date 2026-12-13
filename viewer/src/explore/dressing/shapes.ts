// Shapes the dressings share, in world metres (x east, z south, heights above floor 01), drawn into a Parts mesh.
import { triangulate } from "../../geometry.ts";
import type { Parts } from "../hall/parts.ts";
import type { P } from "./dressing.ts";

type V = [number, number, number];
const STEEL = 0x8d9499, MULLION = 0xe9ebea, GLASS = 0xbfdbe8;

/** A flat outline at height y, facing up or down: a floor finish, a soffit. Over the plan's own floor use y + 0.025. */
export function flat(s: Parts, color: number, rings: P[][], y: number, up = true) {
  for (const [a, b, c] of triangulate(rings)) {
    const flip = ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0) !== up;
    const [p, q, r] = [a, b, c].map(([x, z]): V => [x, y, z]);
    if (flip) s.face(color, p, r, q);
    else s.face(color, p, q, r);
  }
}

/** Draw in a frame at x, z turned `rot` radians like a three.js rotation.y: local +x is world (cos, -sin), +z (sin, cos). */
export function at(s: Parts, x: number, z: number, rot = 0) {
  const c = Math.cos(rot), n = Math.sin(rot);
  const to = (u: number, y: number, v: number): V => [x + u * c + v * n, y, z - u * n + v * c];
  const face = (color: number, ...p: V[]) => s.face(color, ...p.map((q) => to(...q)));
  /** From its low to its high corner. */
  function box(color: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    face(color, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
    face(color, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    face(color, [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]);
    face(color, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    face(color, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    face(color, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
  }
  /** An upright cylinder with its top: a table top, a stool, a lamp. */
  function drum(color: number, u: number, v: number, y0: number, y1: number, r: number, segments = 14) {
    const [wx, , wz] = to(u, 0, v);
    s.column(color, wx, wz, y0, y1, r, segments);
    const ring = (y: number, way: number) => Array.from({ length: segments }, (_, i): V => {
      const a = way * 2 * Math.PI * i / segments;
      return [wx + r * Math.cos(a), y, wz + r * Math.sin(a)];
    });
    s.face(color, ...ring(y1, -1));
    s.face(color, ...ring(y0, 1));
  }
  /** World corner of a local point, for outlines. */
  const corner = (u: number, v: number): P => { const [a, , b] = to(u, 0, v); return [a, b]; };
  return { box, drum, face, corner };
}

/** A glass wall along a line from y0 to y1: white mullions about `bay` m apart and a transom at each height given. */
export function glazing(s: Parts, g: Parts, line: P[], y0: number, y1: number, transoms: number[] = [], bay = 1.5, color = MULLION) {
  line.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = line[i], length = Math.hypot(bx - ax, bz - az), o = at(s, ax, az, Math.atan2(az - bz, bx - ax));
    g.wall(GLASS, ax, az, bx, bz, y0, y1);
    const n = Math.max(1, Math.round(length / bay));
    for (let k = 0; k <= n; k++) o.box(color, k * length / n - 0.03, y0, -0.07, k * length / n + 0.03, y1, 0.07);
    for (const y of [y0 + 0.04, ...transoms, y1 - 0.04]) o.box(color, 0, y - 0.04, -0.06, length, y + 0.04, 0.06);
  });
}

/** A glass balustrade with a steel handrail along a line; its ends may differ in height, as along a stair. */
export function balustrade(s: Parts, g: Parts, line: P[], y: number | number[], color = STEEL) {
  const h = (i: number) => typeof y === "number" ? y : y[i];
  line.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = line[i], a = h(i), b = h(i + 1), l = Math.hypot(bx - ax, bz - az) || 1, u = 0.025 * (bz - az) / l, v = -0.025 * (bx - ax) / l;
    g.face(GLASS, [ax, a, az], [bx, b, bz], [bx, b + 1.05, bz], [ax, a + 1.05, az]);
    s.face(color, [ax - u, a + 1.05, az - v], [bx - u, b + 1.05, bz - v], [bx - u, b + 1.1, bz - v], [ax - u, a + 1.1, az - v]);
    s.face(color, [ax + u, a + 1.05, az + v], [bx + u, b + 1.05, bz + v], [bx + u, b + 1.1, bz + v], [ax + u, a + 1.1, az + v]);
    s.face(color, [ax - u, a + 1.1, az - v], [bx - u, b + 1.1, bz - v], [bx + u, b + 1.1, bz + v], [ax + u, a + 1.1, az + v]);
  });
}

/** Outline of a rectangle or round obstacle, for Dressing.obstacles. */
export function block(x: number, z: number, w: number, d: number, rot = 0): P[] {
  const c = Math.cos(rot), n = Math.sin(rot);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as P[]).map(([i, j]) => [x + i * w / 2 * c + j * d / 2 * n, z - i * w / 2 * n + j * d / 2 * c]);
}
export const round = (x: number, z: number, r: number): P[] =>
  Array.from({ length: 8 }, (_, i) => [x + r / 0.924 * Math.cos((i + 0.5) * Math.PI / 4), z + r / 0.924 * Math.sin((i + 0.5) * Math.PI / 4)]);
