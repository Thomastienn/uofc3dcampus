// The map's shapes (shapes.ts) with fewer corners, the same ones for shapes that lie side by side: each for itself, two shapes drew the edge
// between them up to 5 cm apart, and what is below showed there. Pure, run offline.
import type { Paths64 } from "clipper2-ts";

interface P { x: number; y: number }
/** A corner of a ring, and those taken out between it and the next. */
interface Corner extends P { prev: Corner; next: Corner; gone: P[]; out?: boolean }

const same = (a: P, b: P) => a.x === b.x && a.y === b.y;
/** How far along a-b the point lies: 0 at a, 1 at b. */
const along = (p: P, a: P, b: P) => ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1);
/** How far from a-b it lies. */
const off = (p: P, a: P, b: P) => { const t = Math.min(1, Math.max(0, along(p, a, b))); return Math.hypot(a.x + t * (b.x - a.x) - p.x, a.y + t * (b.y - a.y) - p.y); };
function put<K, V>(m: Map<K, V[]>, k: K, v: V) {
  const at = m.get(k);
  if (at) at.push(v);
  else m.set(k, [v]);
}

/** The shapes with their corners on every `fine`th step. A corner goes where it lies within `tol` of the line past it, from all shapes that have it
 *  or from none; one that lies on the edge of another shape, but for the rounding of a cut, counts as a corner of that one too. */
export function thin(shapes: Paths64[], fine: number, tol: number): Paths64[] {
  const near = new Map<number, P[]>(), at = new Map<string, Corner[]>(), step = 32 * fine, touch = fine / 5, cell = (x: number) => Math.floor(x / step);
  for (const p of new Map(shapes.flat(2).map((p) => [`${p.x},${p.y}`, p])).values()) put(near, cell(p.x), p);
  const rings = shapes.map((s) => s.map((r) => {
    const cs = r.flatMap((a, i) => {
      const b = r[(i + 1) % r.length], on: P[] = [], y0 = Math.min(a.y, b.y) - touch, y1 = Math.max(a.y, b.y) + touch;
      for (let k = cell(Math.min(a.x, b.x) - touch); k <= cell(Math.max(a.x, b.x) + touch); k++)
        for (const p of near.get(k) ?? []) if (p.y >= y0 && p.y <= y1 && off(p, a, b) <= touch && !same(p, a) && !same(p, b)) on.push(p);
      return [a, ...on.sort((p, q) => along(p, a, b) - along(q, a, b))].map(({ x, y }) => ({ x, y, gone: [] as P[] }) as unknown as Corner);
    });
    cs.forEach((c, i) => {
      (c.next = cs[(i + 1) % cs.length]), (c.next.prev = c);
      put(at, `${c.x},${c.y}`, c);
    });
    return cs;
  }));
  for (const t of [tol / 3, tol / 1.5, tol]) for (let again = true; again; ) {
    again = false;
    for (const [k, cs] of at) {
      const { prev: a, next: b, gone } = cs[0], free = (c: Corner) => c.next.next !== c.prev && ((same(c.prev, a) && same(c.next, b)) || (same(c.prev, b) && same(c.next, a)));
      if (!cs.every(free) || ![cs[0], ...gone, ...a.gone].every((p) => off(p, a, b) <= t)) continue;
      for (const c of cs) (c.out = true), c.prev.gone.push(c, ...c.gone), (c.prev.next = c.next), (c.next.prev = c.prev);
      at.delete(k), (again = true);
    }
  }
  return rings.map((s) => s.map((r) => r.filter((c) => !c.out).map(({ x, y }) => ({ x: Math.round(x / fine) * fine, y: Math.round(y / fine) * fine }))));
}
