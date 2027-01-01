import type { Mesh } from "three";
import type { BuiltFloor } from "../../../campus/scene";
import type { World } from "../../motion";

/** bake.ts writes shell last. Each segment has four floats in f.walls and six vertices
 *  in the proxy geometry retained by floorBatch.ts for the walk facade. */
export function shellStart(f: BuiltFloor) {
  if (f.shell != null) return f.shell;
  const shell = f.group.getObjectByName("shell") as Mesh | undefined;
  return Math.max(0, (f.walls?.length ?? 0) - (shell?.geometry.attributes.position.count ?? 0) / 6 * 4);
}

/** The shell, or the bounds of a traced plan without one. */
export function outerWalls(f: BuiltFloor) {
  const walls = f.walls ?? new Float32Array(), shell = walls.slice(shellStart(f));
  if (shell.length || !walls.length) return shell;
  let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
  for (let i = 0; i < walls.length; i += 2) l = Math.min(l, walls[i]), r = Math.max(r, walls[i]), t = Math.min(t, walls[i + 1]), b = Math.max(b, walls[i + 1]);
  return new Float32Array([l, t, r, t, r, t, r, b, r, b, l, b, l, b, l, t]);
}

/** `deep`: half depth across the wall, walkClip's unless given. `wide`: how much further to either side it takes the walls that run across it, not those along it. `framed`: whatever cuts it draws a frame there. */
export interface Opening { x: number; z: number; rot: number; half: number; deep?: number; wide?: number; framed?: true }
interface Wall { x: number; z: number; dx: number; dz: number; len2: number }
const BODY = 0.255, CAMERA = 0.14, CELL = 3;
const bucket = (x: number, z: number) => Math.floor(x / CELL) + Math.floor(z / CELL) * 65536;

/** Clip a wall against the doorway rectangle used by walkClip.ts. Parameters along the wall are 0..1. */
function gap(door: Opening, ax: number, az: number, dx: number, dz: number) {
  const c = Math.cos(door.rot), s = Math.sin(door.rot);
  const x = ax - door.x, z = az - door.z;
  const u = x * c - z * s, v = x * s + z * c;
  const du = dx * c - dz * s || 1e-10, dv = dx * s + dz * c || 1e-10;
  const half = door.half + (Math.abs(du) > Math.abs(dv) ? door.wide ?? 0 : 0), a = (-half - u) / du, b = (half - u) / du;
  const deep = door.deep ?? 0.2, p = (-deep - v) / dv, q = (deep - v) / dv;
  const start = Math.max(0, Math.min(a, b), Math.min(p, q)), to = Math.min(1, Math.max(a, b), Math.max(p, q));
  return start < to ? { start, to } : null;
}

/** What the openings leave of a wall from (x, z) along (dx, dz): stretches of its 0..1. */
export function runs(doors: Opening[], x: number, z: number, dx: number, dz: number) {
  const cuts = [], left: [number, number][] = [];
  for (const door of doors) {
    const pad = door.half + (door.wide ?? 0) + (door.deep ?? 0.2);
    if (door.x < Math.min(x, x + dx) - pad || door.x > Math.max(x, x + dx) + pad ||
      door.z < Math.min(z, z + dz) - pad || door.z > Math.max(z, z + dz) + pad) continue;
    const cut = gap(door, x, z, dx, dz);
    if (cut) cuts.push(cut);
  }
  let t = 0;
  for (const { start, to } of cuts.sort((a, b) => a.start - b.start)) {
    if (start > t) left.push([t, start]);
    t = Math.max(t, to);
  }
  if (t < 1) left.push([t, 1]);
  return left;
}

const SCRAP = 0.3; // m, a piece shorter than this is no wall on its own
/** Less the scraps that cutting leaves: short pieces that no other wall meets. `cut`: the pieces to look at, where each starts. */
export function tidy(walls: ArrayLike<number>, cut = Array.from({ length: walls.length / 4 }, (_, k) => 4 * k)) {
  const all = Array.from(walls), far = (i: number, j: number) => Math.hypot(all[i] - all[j], all[i + 1] - all[j + 1]);
  const met = (i: number) => all.some((_, j) => j % 2 === 0 && j >> 2 !== i >> 2 && (far(i, j) < 0.05 || far(i + 2, j) < 0.05));
  const scraps = new Set(cut.filter((i) => far(i, i + 2) < SCRAP && !met(i)).map((i) => i / 4));
  return { walls: Float32Array.from(all.filter((_, i) => !scraps.has(i >> 2))), kept: (k: number) => !scraps.has(k) };
}
/** The walls with the links' openings taken out, those of `outer` out of the outer walls (from `shell` on) too, and the scraps that leaves. `from[i / 4]`: the index of the wall that wall i was. */
export function opened(walls: Float32Array, shell: number, gaps: Opening[], outer: Opening[] = []) {
  const out: number[] = [], from: number[] = [], cut: number[] = [], all = [...gaps, ...outer];
  for (let i = 0; i < walls.length; i += 4) {
    const [x, z] = [walls[i], walls[i + 1]], dx = walls[i + 2] - x, dz = walls[i + 3] - z;
    for (const [a, b] of runs(i < shell ? gaps : all, x, z, dx, dz)) {
      if (b - a < 1) cut.push(out.length);
      out.push(x + a * dx, z + a * dz, x + b * dx, z + b * dz);
      from.push(i);
    }
  }
  const { walls: left, kept } = tidy(out, cut), was = from.filter((_, k) => kept(k));
  return { walls: left, shell: 4 * was.filter((i) => i < shell).length, from: was };
}

const THICK = 0.5; // m, the thickest wall
/** The ends of the walls that `gaps` cut, from face to face: a plan draws only the two faces, and one would look in between them. `walls`: what is left of them. */
export function reveals(walls: Float32Array, gaps: Opening[]) {
  const out: [number, number][][] = [];
  for (const g of gaps) {
    const c = Math.cos(g.rot), s = Math.sin(g.rot), deep = g.deep ?? 0.2, half = g.half + (g.wide ?? 0);
    const ends: number[][] = []; // across the way and along it
    for (let i = 0; i < walls.length; i += 2) {
      const x = walls[i] - g.x, z = walls[i + 1] - g.z;
      ends.push([x * c - z * s, x * s + z * c]);
    }
    const on = ([u, v]: number[], edge: number) => Math.abs(u - edge) < 0.02 && Math.abs(v) < deep + 0.02;
    for (const edge of [-half, half]) {
      const cut: number[] = [], there: number[][] = []; // `there`: a wall the plan draws along the edge itself
      for (let i = 0; i < ends.length; i += 2) for (const [p, q] of [[ends[i], ends[i + 1]], [ends[i + 1], ends[i]]]) {
        if (on(p, edge) && Math.abs(q[0]) > half - 0.02) cut.push(p[1]);
        if (Math.abs(p[0] - edge) < 0.02 && Math.abs(q[0] - edge) < 0.02 && p[1] < q[1]) there.push([p[1], q[1]]);
      }
      cut.sort((a, b) => a - b).forEach((v, k) => {
        const from = cut[k - 1], mid = (from + v) / 2, u = edge + (g.rot > 0 ? 0.01 * Math.sign(edge) : 0); // the next building, which sees the way from the other side, can have one in the same place
        if (k && v - from > 0.04 && v - from < THICK && !there.some(([a, b]) => a < mid && b > mid)) out.push([from, v].map((w): [number, number] => [g.x + u * c + w * s, g.z - u * s + w * c]));
      });
    }
  }
  return out;
}

/** Open the plan at graph doors but leave the facade intact. Walls are indexed in all cells
 *  a player's disc can touch from, so motion and camera checks only need the local cell.
 *  `rings`: obstacles. `past`: corridors beyond the facade that have a slab of their own. `seats`: whether one can stand at x, z without one. */
export function partitions(f: BuiltFloor, doors: Opening[], rings: [number, number][][] = [], past: [number, number][][] = [], seats?: (x: number, z: number) => boolean) {
  const cells = new Map<number, Wall[]>();
  const walls = f.walls ?? [], shell = shellStart(f);
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  function segment(x: number, z: number, dx: number, dz: number) {
    const wall = { x, z, dx, dz, len2: dx * dx + dz * dz };
    if (!wall.len2) return;
    const i0 = Math.floor((Math.min(x, x + dx) - BODY) / CELL), i1 = (Math.max(x, x + dx) + BODY) / CELL;
    const j0 = Math.floor((Math.min(z, z + dz) - BODY) / CELL), j1 = (Math.max(z, z + dz) + BODY) / CELL;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const key = bucket(i * CELL, j * CELL);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key)!.push(wall);
    }
  }
  for (let i = 0; i < walls.length; i += 4) {
    const x = walls[i], z = walls[i + 1], bx = walls[i + 2], bz = walls[i + 3];
    const x0 = Math.min(x, bx), x1 = Math.max(x, bx), z0 = Math.min(z, bz), z1 = Math.max(z, bz);
    left = Math.min(left, x0); right = Math.max(right, x1);
    top = Math.min(top, z0); bottom = Math.max(bottom, z1);
    const dx = bx - x, dz = bz - z;
    for (const [t, to] of i < shell ? runs(doors, x, z, dx, dz) : [[0, 1]]) segment(x + t * dx, z + t * dz, (to - t) * dx, (to - t) * dz);
  }
  // Obstacles (explore/hall): closed outlines, which also keep a landing from the middle of a seat.
  for (const ring of rings) ring.forEach(([x, z], i) => { const [bx, bz] = ring[(i + 1) % ring.length]; segment(x, z, bx - x, bz - z); });
  const within = (x: number, z: number, list: [number, number][][]) => list.some((r) => r.reduce((odd, [ax, az], i) => {
    const [bx, bz] = r[(i + 1) % r.length];
    return (az > z) !== (bz > z) && x < ax + (bx - ax) * (z - az) / (bz - az) ? !odd : odd;
  }, false));
  // Some traced plans have walls but no shell. At least keep the player on their plan.
  if (shell === walls.length && right - left > 1 && bottom - top > 1) {
    for (const x of [left, right]) segment(x, top, 0, bottom - top);
    for (const z of [top, bottom]) segment(left, z, right - left, 0);
  }

  /** Translation along the contact normal of the nearest wall. */
  function contact(x: number, z: number, radius: number) {
    const near = cells.get(bucket(x, z));
    if (!near) return null;
    let nx = 0, nz = 0, best = radius * radius;
    for (const w of near) {
      const u = x - w.x, v = z - w.z, t = Math.max(0, Math.min(1, (u * w.dx + v * w.dz) / w.len2));
      const dx = u - t * w.dx, dz = v - t * w.dz, d = dx * dx + dz * dz;
      if (d < best) best = d, nx = dx, nz = dz;
    }
    if (best === radius * radius) return null;
    const scale = (radius + 1e-6) / (Math.sqrt(best) || 1) - 1;
    return { x: nx * scale, z: nz * scale };
  }
  // A few graph nodes are beyond the facade, e.g. on a link to another building. A landing
  // must also be on the slab. Count shell crossings toward +X to exclude voids and courtyards.
  function clear(x: number, z: number) {
    if (contact(x, z, BODY) || within(x, z, rings)) return false;
    if (shell === walls.length) return right - left <= 1 || bottom - top <= 1 ||
      (x >= left && x <= right && z >= top && z <= bottom);
    let inside = false;
    for (let i = shell; i < walls.length; i += 4) {
      const ax = walls[i], az = walls[i + 1], bx = walls[i + 2], bz = walls[i + 3];
      if ((az > z) !== (bz > z) && x < ax + (bx - ax) * (z - az) / (bz - az)) inside = !inside;
    }
    return inside || within(x, z, past) || !!seats?.(x, z);
  }
  const world: World = {
    move(x, z, dx, dz) {
      const steps = Math.ceil(Math.hypot(dx, dz) / (BODY / 2));
      for (let k = 0; k < steps; k++) {
        let u = x + dx / steps, v = z + dz / steps;
        for (let j = 0; j < 4; j++) {
          const push = contact(u, v, BODY);
          if (!push) { x = u; z = v; break; }
          u += push.x; v += push.z;
        }
      }
      return { x, z };
    },
    boom(x, z, dx, dz) {
      const n = Math.ceil(Math.hypot(dx, dz) / CAMERA);
      for (let i = 1; i <= n; i++) {
        if (!contact(x + dx * i / n, z + dz * i / n, CAMERA)) continue;
        let lo = (i - 1) / n, hi = i / n;
        for (let j = 0; j < 4; j++) {
          const t = (lo + hi) / 2;
          if (contact(x + t * dx, z + t * dz, CAMERA)) hi = t;
          else lo = t;
        }
        return lo;
      }
      return 1;
    },
  };
  return { world, clear };
}
