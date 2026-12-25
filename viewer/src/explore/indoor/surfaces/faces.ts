// The wall faces of a walked storey: the space each one belongs to, the way into it, and its windows.
// The plans mark no windows. GUESS: a face with only the outer wall behind it has them, in the building's style (palette.ts).
import type { Area } from "../../../campus/selection/underTap.ts";
import type { BuiltFloor } from "../../../campus/scene";
import type { Steps } from "../../../paced.ts";
import { nearby, within } from "../nearby.ts";
import type { Glazing } from "./palette.ts";

/** A window, metres along its face. `deep`: from the face to the outside of the wall. `full`: glass from the floor up. */
export interface Pane { from: number; to: number; deep: number; full: boolean }
/** (ux, uz) along the face, (nx, nz) into `space`; no space where the plan names none on either side. `shared`: the other side of the same line is another space's face. */
export interface Face { x: number; z: number; ux: number; uz: number; length: number; nx: number; nz: number; space?: Area; shared?: boolean; panes: Pane[] }

const PROBE = 0.12; // m off a wall: past the 5 cm an outline can be off (its points are whole decimetres)
const DEEP = 1.5; // m, thickest outer wall
const CELL = 0.3, REVEAL = 0.1, MIN_PANE = 0.45; // m: the wall left at each end of a stretch, and the narrowest window
const HALL = 200; // m2: GUESS, a larger room is a theatre, a gym or a hall without windows

const extent = (r: Area["ring"]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;

/** What a space is walked as. GUESS: a large room the plan gives no number (the ground floors of SS and EDC) is the open hall between the numbered ones. */
export const kindOf = (a: Area) => (a.kind === "room" && !a.label && extent(a.ring) > HALL ? "corridor" : a.kind);

/** The faces of the inner walls (those before `shell`). `closed(j)`: shell wall `j` has no outside behind it. `glassy`: corridors at the outer wall are glass from the floor up. */
export function* faces(f: BuiltFloor, walls: Float32Array, shell: number, glazing: Glazing, glassy: boolean, closed: (j: number) => boolean = () => false): Steps<Face[]> {
  const spaces = (f.areas ?? []).filter((a) => a.kind).map((a) => {
    const xs = a.ring.map((p) => p[0]), zs = a.ring.map((p) => p[1]);
    return { a, has: within(a.ring), x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  const spacesBy = nearby(spaces.length, (i) => { const { x0, z0, x1, z1 } = spaces[i]; return [x0, z0, x1, z1]; });
  const at = (x: number, z: number) => {
    for (const i of spacesBy(x, z, x, z)) {
      const s = spaces[i];
      if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.has(x, z)) return s.a;
    }
  };
  const innerBy = nearby(shell / 4, (k) => walls.subarray(4 * k, 4 * k + 4));
  const outerBy = nearby((walls.length - shell) / 4, (k) => walls.subarray(shell + 4 * k, shell + 4 * k + 4));
  const lit = new Map<Area, boolean>(); // whether a space may have windows
  const windowed = (a: Area) => {
    if (!lit.has(a)) {
      const kind = kindOf(a), size = extent(a.ring);
      lit.set(a, f.y >= 0 && !/[UVWX]$/.test(a.label ?? "") && (kind === "corridor" || kind === "stair" || kind === "room" && size > 4 && (glassy || size < HALL)));
    }
    return lit.get(a)!;
  };

  /** How thick the outer wall is behind the point `s` along a face, or null where something else lies there. */
  function outer({ x, z, ux, uz, nx, nz }: Face, near: number[], s: number) {
    const px = x + ux * s, pz = z + uz * s;
    let deep = Infinity;
    for (const j of near) {
      const dx = walls[j + 2] - walls[j], dz = walls[j + 3] - walls[j + 1], run = dx * ux + dz * uz;
      const t = ((px - walls[j]) * ux + (pz - walls[j + 1]) * uz) / run;
      if (t < 0 || t > 1) continue;
      const d = (px - walls[j] - t * dx) * nx + (pz - walls[j + 1] - t * dz) * nz;
      if (d > -0.03 && d < Math.min(deep, DEEP)) deep = Math.max(0, d);
    }
    if (deep === Infinity) return null;
    for (let k = PROBE; k < deep - 0.05; k += PROBE) if (at(px - nx * k, pz - nz * k)) return null;
    return deep;
  }

  function panes(face: Face): Pane[] {
    const near: number[] = [], out: Pane[] = [], { x, z, ux, uz, nx, nz, length, space } = face;
    if (length < MIN_PANE || !space || !windowed(space)) return out;
    for (const k of outerBy(x, z, x + ux * length, z + uz * length, DEEP + 0.05)) { // outer() asks for no wall farther behind the face
      const j = shell + 4 * k, dx = walls[j + 2] - walls[j], dz = walls[j + 3] - walls[j + 1], l = Math.hypot(dx, dz);
      const off = (x - walls[j]) * nx + (z - walls[j + 1]) * nz;
      if (l > CELL && Math.abs(dx * ux + dz * uz) > 0.985 * l && Math.abs(off) < 0.2 * (length + l) + DEEP && !closed(j)) near.push(j);
    }
    if (!near.length) return out;
    const n = Math.floor(length / CELL), runs: { a: number; b: number; deep: number }[] = [];
    for (let i = 0; i < n; i++) {
      const a = i * length / n, b = (i + 1) * length / n, deep = outer(face, near, (a + b) / 2), last = runs.at(-1);
      if (deep == null) continue;
      if (last?.b === a && Math.abs(last.deep - deep) < 0.1) last.b = b;
      else runs.push({ a, b, deep });
    }
    const full = glassy && kindOf(space) === "corridor";
    for (const { a, b, deep } of runs) {
      const from = a + REVEAL, l = b - a - 2 * REVEAL, count = Math.max(1, Math.floor((l + glazing.pier) / (glazing.width + glazing.pier)));
      if (l < MIN_PANE) continue;
      const w = (l - (count - 1) * glazing.pier) / count;
      for (let k = 0; k < count; k++) out.push({ from: from + k * (w + glazing.pier), to: from + k * (w + glazing.pier) + w, deep, full });
    }
    return out;
  }

  /** Whether another inner wall runs along wall `i`, less than the probe off its point (x, z) on the side (nx, nz). */
  function backed(i: number, x: number, z: number, nx: number, nz: number) {
    for (const k of innerBy(x, z, x, z, PROBE + 0.06)) {
      const j = 4 * k, ax = walls[j] - x, az = walls[j + 1] - z, dx = walls[j + 2] - walls[j], dz = walls[j + 3] - walls[j + 1], run = dx * -nz + dz * nx;
      const s = -(ax * -nz + az * nx) / run;
      if (j === i || !(s >= 0 && s <= 1) || Math.abs(dx * nx + dz * nz) > 0.1 * Math.abs(run)) continue;
      const off = (ax + s * dx) * nx + (az + s * dz) * nz;
      if (off > 0.01 && off < PROBE + 0.05) return true;
    }
    return false;
  }

  const out: Face[] = [], drawn = new Set<string>();
  for (let i = 0; i < shell; i += 4) {
    if (i % 64 === 0) yield;
    const x = walls[i], z = walls[i + 1], length = Math.hypot(walls[i + 2] - x, walls[i + 3] - z);
    const line = [[x, z], [walls[i + 2], walls[i + 3]]].map((p) => p.map((v) => v.toFixed(2)).join()).sort().join(" ");
    if (length < 1e-3 || drawn.has(line)) continue; // some plans draw a wall there and back: two in one place flicker
    drawn.add(line);
    const ux = (walls[i + 2] - x) / length, uz = (walls[i + 3] - z) / length, mx = x + ux * length / 2, mz = z + uz * length / 2;
    const sides = [1, -1].flatMap((k) => {
      const nx = -uz * k, nz = ux * k, space = at(mx + nx * PROBE, mz + nz * PROBE);
      return space ? [{ nx, nz, space }] : [];
    });
    // a wall thinner than the probe has a space on both sides: the wall's other face lies behind this one
    const front = sides.length < 2 ? sides : sides.filter((s) => !backed(i, mx, mz, s.nx, s.nz)), mine = front.length ? front : sides;
    for (const { nx, nz, space } of mine) {
      const face: Face = { x, z, ux, uz, length, nx, nz, space, shared: mine.length > 1, panes: [] };
      face.panes = panes(face);
      out.push(face);
    }
    if (!mine.length) out.push({ x, z, ux, uz, length, nx: 0, nz: 0, panes: [] });
  }
  return out;
}

/** The walls of `outer` less the stretches of `clear` that run along them (within 12 cm: a window keeps the depth of its first metre, panes()). */
export function without(outer: Float32Array, clear: number[][]) {
  const left: number[] = [];
  for (let i = 0; i < outer.length; i += 4) {
    const [ax, az, bx, bz] = outer.subarray(i, i + 4), l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
    const cuts = clear.flatMap(([px, pz, qx, qz]) => {
      const off = (x: number, z: number) => Math.abs((x - ax) * uz - (z - az) * ux), s = (x: number, z: number) => (x - ax) * ux + (z - az) * uz;
      return off(px, pz) < 0.12 && off(qx, qz) < 0.12 ? [[s(px, pz), s(qx, qz)].sort((a, b) => a - b)] : [];
    }).sort((a, b) => a[0] - b[0]);
    let t = 0;
    for (const [a, b] of [...cuts, [l, l]]) {
      if (Math.min(a, l) > t) left.push(ax + ux * t, az + uz * t, ax + ux * Math.min(a, l), az + uz * Math.min(a, l));
      t = Math.max(t, b);
    }
  }
  return left;
}
