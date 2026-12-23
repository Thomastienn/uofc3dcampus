// Where the walls carry the building's code and floor in big letters: on the wall one walks towards at the end of a corridor or at a
// crossing, on the one before one coming in or out of a stair or elevator, and here and there along a hall with nothing else on it. GUESS: illustrative.
import { kindOf, type Face } from "../surfaces/faces.ts";
import type { Ways } from "./ways.ts";

export type Segment = [number, number, number, number];
/** Someone at (x, z) looking along the unit vector (ux, uz), `far` metres at most. `weight`: how much it matters that they know where they are; 0 beside a hall they walk along. */
export interface Look { x: number; z: number; ux: number; uz: number; far: number; weight: number }
/** A clear stretch of wall `w` wide around (x, z), facing (nx, nz). */
export interface Spot { x: number; z: number; nx: number; nz: number; w: number }

const WIDEST = 5, LEAST = 1.5; // m of wall one takes
const MARGIN = 0.22; // m kept to a corner, a doorway or a window
const RUN = 5; // m walked straight towards a wall that make it worth painting
const APART = 9, SPARSE = 16; // m between two that face the same way, and from one beside a hall to any other
const ASIDE = 2.5; // m a graphic may stand off the line of sight

/** Metres from (x, z) along the unit vector (ux, uz) to the first of `walls`, `far` at most. */
export function reach(walls: Segment[], x: number, z: number, ux: number, uz: number, far: number) {
  for (const [ax, az, bx, bz] of walls) {
    const dx = bx - ax, dz = bz - az, px = ax - x, pz = az - z, across = ux * dz - uz * dx;
    const s = (px * dz - pz * dx) / across, k = (px * uz - pz * ux) / across;
    if (s > 0 && s < far && k >= 0 && k <= 1) far = s;
  }
  return far;
}

/** What one looks at who walks the corridors: the wall ahead wherever the way does not go straight on, and both sides of a long way. */
export function outlooks({ spots, onward }: Ways): Look[] {
  const out: Look[] = [];
  spots.forEach(({ at: [x, z], hall }, i) => {
    if (!hall) return;
    const on = onward(i), dir = (a: number, b: number) => {
      const dx = spots[b].at[0] - spots[a].at[0], dz = spots[b].at[1] - spots[a].at[1], l = Math.hypot(dx, dz) || 1;
      return { ux: dx / l, uz: dz / l, l };
    };
    for (const from of on) {
      const { ux, uz } = dir(from, i), ahead = (a: number, b: number) => { const d = dir(a, b); return d.ux * ux + d.uz * uz; };
      if (on.some((to) => to !== from && ahead(i, to) > 0.7)) continue;
      let run = dir(from, i).l, at = from, before = i;
      while (run < 20) {
        const next = onward(at).find((k) => k !== before && ahead(k, at) > 0.9);
        if (next === undefined) break;
        run += dir(at, next).l, before = at, at = next;
      }
      if (run >= RUN) out.push({ x, z, ux, uz, far: 10, weight: run });
    }
    if (on.length === 2) for (const s of [1, -1]) {
      const { ux, uz } = dir(on[0], on[1]);
      out.push({ x, z, ux: s * -uz, uz: s * ux, far: 5, weight: 0 });
    }
  });
  return out;
}

const CELL = 5; // m
/** The items by where they are, so that a look down a hall does not go through all walls of the storey. `ends`: an item's two ends. */
function nearby<T>(items: T[], ends: (t: T) => Segment) {
  const cells = new Map<number, T[]>(), at = (v: number) => Math.floor(v / CELL);
  const each = ([ax, az, bx, bz]: Segment, visit: (key: number) => void) => {
    for (let i = at(Math.min(ax, bx) - 0.05); i <= at(Math.max(ax, bx) + 0.05); i++)
      for (let j = at(Math.min(az, bz) - 0.05); j <= at(Math.max(az, bz) + 0.05); j++) visit(i * 65536 + j);
  };
  for (const t of items) each(ends(t), (key) => { const list = cells.get(key); list ? list.push(t) : cells.set(key, [t]); });
  return (box: Segment) => {
    const found = new Set<T>();
    each(box, (key) => cells.get(key)?.forEach((t) => found.add(t)));
    return [...found];
  };
}

/** The stretch of wall around `s` on a face, on over the faces in line with it, without its windows. */
function stretch(all: Face[], face: Face, s: number) {
  const { x, z, ux, uz, nx, nz } = face, pieces: [number, number][] = [], cuts: [number, number][] = [];
  for (const o of all) {
    if (o.nx * nx + o.nz * nz < 0.999 || !o.space || kindOf(o.space) !== kindOf(face.space!) || Math.abs((o.x - x) * nx + (o.z - z) * nz) > 0.03) continue;
    const a = (o.x - x) * ux + (o.z - z) * uz, way = Math.sign(o.ux * ux + o.uz * uz), b = a + way * o.length;
    if (Math.max(a, b) < s - WIDEST || Math.min(a, b) > s + WIDEST) continue;
    pieces.push([Math.min(a, b), Math.max(a, b)]);
    for (const p of o.panes) cuts.push([a + way * p.from, a + way * p.to].sort((p, q) => p - q) as [number, number]);
  }
  let from = s, to = s;
  for (let grown = true; grown;) {
    grown = false;
    for (const [a, b] of pieces) if (a <= to + 0.02 && b >= from - 0.02 && (a < from - 1e-6 || b > to + 1e-6)) from = Math.min(from, a), to = Math.max(to, b), grown = true;
  }
  for (const [a, b] of cuts) {
    if (a <= s && b >= s) return null;
    if (b < s) from = Math.max(from, b);
    else to = Math.min(to, a);
  }
  return { from: from + MARGIN, to: to - MARGIN };
}

/** The walls to paint for those looks, the weightiest first. `walls`: everything that ends a line of sight, shut doors too. */
export function murals(looks: Look[], all: Face[], walls: Segment[], free: (s: Spot) => boolean = () => true): Spot[] {
  const out: Spot[] = [];
  const halls = nearby(all.filter((f) => f.space && kindOf(f.space) === "corridor"), (f) => [f.x, f.z, f.x + f.ux * f.length, f.z + f.uz * f.length]);
  const solid = nearby(walls, (w) => w);
  for (const { x, z, ux, uz, far, weight } of [...looks].sort((a, b) => b.weight - a.weight)) {
    // they see one already
    if (out.some((o) => { const d = Math.hypot(o.x - x, o.z - z); return d < APART && o.nx * ux + o.nz * uz < -0.7 || !weight && d < SPARSE; })) continue;
    const d = reach(solid([x, z, x + ux * far, z + uz * far]), x, z, ux, uz, far), px = x + ux * d, pz = z + uz * d;
    if (d === far) continue;
    const face = halls([px, pz, px, pz]).find((f) => {
      const s = (px - f.x) * f.ux + (pz - f.z) * f.uz;
      return f.nx * ux + f.nz * uz < -0.7 && s > -0.01 && s < f.length + 0.01 && Math.abs((px - f.x) * f.nx + (pz - f.z) * f.nz) < 0.03;
    });
    const s = face && (px - face.x) * face.ux + (pz - face.z) * face.uz, room = face && stretch(halls([px - face.ux * WIDEST, pz - face.uz * WIDEST, px + face.ux * WIDEST, pz + face.uz * WIDEST]), face, s!);
    if (!face || !room) continue;
    const w = Math.min(WIDEST, room.to - room.from), mid = Math.min(room.to - w / 2, Math.max(room.from + w / 2, s!));
    if (w < LEAST || Math.abs(mid - s!) > ASIDE) continue;
    const spot = { x: face.x + face.ux * mid, z: face.z + face.uz * mid, nx: face.nx, nz: face.nz, w };
    if (!out.some((o) => Math.hypot(o.x - spot.x, o.z - spot.z) < APART && o.nx * spot.nx + o.nz * spot.nz > 0.7) && free(spot)) out.push(spot);
  }
  return out;
}
