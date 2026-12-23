// Triangles less convex outlines, for the holes a way leaves in a floor and in the ceiling over it.
import type { Point } from "../../../../schema/floorplan";

/** The part of a convex outline on one side (`sign`) of the line from a to b. */
function side(poly: Point[], [ax, az]: Point, [bx, bz]: Point, sign: number) {
  const off = ([x, z]: Point) => sign * ((bx - ax) * (z - az) - (bz - az) * (x - ax));
  return poly.flatMap((p, i): Point[] => {
    const q = poly[(i + 1) % poly.length], u = off(p), v = off(q), k = u / (u - v);
    return [...u >= 0 ? [p] : [], ...u > 0 && v < 0 || u < 0 && v > 0 ? [[p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])] as Point] : []];
  });
}
const area = (r: Point[]) => r.reduce((s, [x, z], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * z; }, 0) / 2;

/** What `holes` leave of `triangles`, as triangles. */
export function cutOut(triangles: Point[][], holes: Point[][]) {
  let left = triangles;
  for (const hole of holes) {
    const turn = Math.sign(area(hole));
    left = left.flatMap((poly) => {
      const parts: Point[][] = [];
      let rest = poly;
      for (let i = 0; i < hole.length && rest.length > 2; i++) {
        const a = hole[i], b = hole[(i + 1) % hole.length], out = side(rest, a, b, -turn);
        if (Math.abs(area(out)) > 1e-6) parts.push(out);
        rest = side(rest, a, b, turn);
      }
      return Math.abs(area(rest)) > 1e-6 || rest.length > 2 ? parts : [poly];
    });
  }
  return left.flatMap((p) => p.slice(2).map((c, i) => [p[0], p[i + 1], c]));
}
