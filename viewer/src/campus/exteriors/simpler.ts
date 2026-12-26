// The plain city's shapes made small for its file: walls and roofs in fewer triangles, those in an order that zips well. Not in the app: bake/plain.ts runs it.
// @ts-expect-error @types/three leaves this module out
import { MeshoptSimplifier } from "three/examples/jsm/libs/meshopt_simplifier.module.js";
import { STEP, type Shape } from "./shapes.ts";

/** Corners in metres. */
interface Mesh { pos: number[]; tris: number[] }

const SLACK = 0.015; // m a surface may move: flat walls lose the seams between their panels. Less than a STEP, or what is one thick shrinks to nothing
await MeshoptSimplifier.ready;

const normal = (pos: number[], [a, b, c]: number[]) => {
  const [u, v] = [b, c].map((k) => [0, 1, 2].map((d) => pos[3 * k + d] - pos[3 * a + d]));
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};
/** Up or down, or if neither east or west, or if neither south or north: never the same for the two sides of a sheet. */
const facing = (n: number[]) => {
  const most = Math.max(...n.map(Math.abs));
  return n[[1, 0, 2].find((d) => Math.abs(n[d]) > most / 10) ?? 1] > 0;
};

/** The meshes as one shape: corners at one place are one corner, whatever their materials. `sides`: but one for the faces of each side of a sheet. */
export function welded(meshes: Mesh[], sides = false): Shape {
  const at = new Map<string, number>(), pos: number[] = [], tris: number[] = [];
  for (const m of meshes) for (let i = 0; i < m.tris.length; i += 3) {
    const t = m.tris.slice(i, i + 3), side = sides && facing(normal(m.pos, t));
    const [a, b, c] = t.map((k) => {
      const p = m.pos.slice(3 * k, 3 * k + 3).map((v) => Math.round(v / STEP)), key = `${p},${side}`;
      if (p.some((v) => Math.abs(v) > 32767)) throw new Error("a model reaches past the int16 range: raise STEP");
      return at.get(key) ?? (at.set(key, at.size), pos.push(...p), at.size - 1);
    });
    if (a !== b && b !== c && c !== a) tris.push(a, b, c);
  }
  return { pos, tris };
}

/** The triangles of each part of a shape that touches no other. */
function parts({ pos, tris }: Shape): number[][] {
  const at = new Map<string, number>(), up: number[] = [], out = new Map<number, number[]>();
  const top = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < pos.length / 3; i++) {
    const key = pos.slice(3 * i, 3 * i + 3).join();
    up.push(at.get(key) ?? (at.set(key, i), i));
  }
  for (let i = 0; i < tris.length; i += 3) up[top(tris[i])] = up[top(tris[i + 1])] = top(tris[i + 2]);
  tris.forEach((v) => out.get(top(v))?.push(v) ?? out.set(top(v), [v]));
  return [...out.values()];
}

/** The meshes as one shape in fewer triangles. The simplifier shrinks to nothing what is closed and has no thickness, at no cost it sees: that took
 *  the roofs off bus shelters, so the two sides of a sheet share no corner. And it counts in 32-bit floats of the whole's size, which over a
 *  kilometre of road signs moved corners by 20 cm: so each part alone. One that still loses surface stays as it is. */
export function lighter(meshes: Mesh[]): Shape {
  const { pos, tris } = welded(meshes, true), area = (t: number[]) => { let s = 0; for (let i = 0; i < t.length; i += 3) s += Math.hypot(...normal(pos, t.slice(i, i + 3))); return s; };
  const less = parts({ pos, tris }).flatMap((part) => {
    const own = [...new Set(part)], at = new Map(own.map((v, i) => [v, i])), low = [0, 1, 2].map((d) => own.reduce((m, v) => Math.min(m, pos[3 * v + d]), Infinity));
    const near = Float32Array.from(own.flatMap((v) => low.map((o, d) => (pos[3 * v + d] - o) * STEP)));
    const few = [...MeshoptSimplifier.simplify(Uint32Array.from(part, (v) => at.get(v)!), near, 3, 0, SLACK, ["ErrorAbsolute"])[0] as Uint32Array].map((i) => own[i]);
    return area(few) > 0.99 * area(part) ? few : part;
  });
  return welded([{ pos: pos.map((v) => v * STEP), tris: less }]);
}

/** The triangles in an order where each shares corners with the few before it: the corner numbers are then small and gzip well. */
export function chained({ pos, tris }: Shape): Shape {
  const at = new Map<number, number[]>(), used = new Set<number>(), when = new Map<number, number>(), out: number[] = [];
  tris.forEach((v, i) => at.get(v)?.push(i - (i % 3)) ?? at.set(v, [i - (i % 3)]));
  let recent: number[] = [], first = 0, now = 0;
  while (out.length < tris.length) {
    let next = -1, best = 0;
    for (const v of recent) for (const t of at.get(v)!) {
      if (used.has(t)) continue;
      const score = [0, 1, 2].reduce((s, k) => s + (when.has(tris[t + k]) ? 0.5 + 1 / (1 + now - when.get(tris[t + k])!) : 0), 0);
      if (score > best) (best = score), (next = t);
    }
    if (next < 0) {
      while (used.has(first)) first += 3;
      next = first;
    }
    used.add(next);
    for (const v of tris.slice(next, next + 3)) out.push(v), when.set(v, now++), (recent = [...recent.filter((r) => r !== v), v].slice(-12));
  }
  return { pos, tris: out };
}
