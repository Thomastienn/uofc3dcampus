import type { Mesh } from "three";
import type { BuiltFloor } from "../../campus/scene";
import type { World } from "../motion";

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

/** `deep`: half depth across the wall, walkClip's unless given. */
export interface Opening { x: number; z: number; rot: number; half: number; deep?: number }
interface Wall { x: number; z: number; dx: number; dz: number; len2: number }
const BODY = 0.255, CAMERA = 0.14, CELL = 3;
const bucket = (x: number, z: number) => Math.floor(x / CELL) + Math.floor(z / CELL) * 65536;

/** An inferred door's link to the room centre can be very oblique. Align the cut with the
 *  closest wall it sits on, falling back to the graph link in the absence of a wall. */
export function inferDoor(walls: Float32Array | undefined, x: number, z: number, rot: number) {
  let best = 0.24;
  const close = [];
  if (walls) for (let i = 0; i < walls.length; i += 4) {
    const ax = walls[i], az = walls[i + 1], dx = walls[i + 2] - ax, dz = walls[i + 3] - az;
    const len2 = dx * dx + dz * dz;
    if (len2 < 0.6 ** 2) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const u = ax + t * dx - x, v = az + t * dz - z;
    if (u * u + v * v > 0.4 ** 2) continue;
    close.push({ u, v, dx, dz, len2 });
    const d = Math.hypot(u, v);
    if (d < best) best = d, rot = Math.atan2(-dz, dx);
  }
  // A guessed door is often on one face of a partition. Centre the clipping box
  // between the two plan lines so both faces open within walkClip's 20 cm half-depth.
  const s = Math.sin(rot), c = Math.cos(rot);
  let lo = 0, hi = 0;
  for (const w of close) {
    if ((w.dx * s + w.dz * c) ** 2 > 0.01 * w.len2) continue;
    const depth = w.u * s + w.v * c;
    lo = Math.min(lo, depth);
    hi = Math.max(hi, depth);
  }
  const offset = (lo + hi) / 2;
  return { rot, point: [x + offset * s, z + offset * c] as [number, number] };
}

/** Clip a wall against the doorway rectangle used by walkClip.ts. Parameters along the wall are 0..1. */
function gap(door: Opening, ax: number, az: number, dx: number, dz: number) {
  const c = Math.cos(door.rot), s = Math.sin(door.rot);
  const x = ax - door.x, z = az - door.z;
  const u = x * c - z * s, v = x * s + z * c;
  const du = dx * c - dz * s || 1e-10, dv = dx * s + dz * c || 1e-10;
  const a = (-door.half - u) / du, b = (door.half - u) / du;
  const deep = door.deep ?? 0.2, p = (-deep - v) / dv, q = (deep - v) / dv;
  const start = Math.max(0, Math.min(a, b), Math.min(p, q)), to = Math.min(1, Math.max(a, b), Math.max(p, q));
  return start < to ? { start, to } : null;
}

/** What the openings leave of a wall from (x, z) along (dx, dz): stretches of its 0..1. */
export function runs(doors: Opening[], x: number, z: number, dx: number, dz: number) {
  const cuts = [], left: [number, number][] = [];
  for (const door of doors) {
    const pad = door.half + (door.deep ?? 0.2);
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

/** Open the plan at graph doors but leave the facade intact. Walls are indexed in all cells
 *  a player's disc can touch from, so motion and camera checks only need the local cell. */
export function partitions(f: BuiltFloor, doors: Opening[], rings: [number, number][][] = []) {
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
  const within = (x: number, z: number) => rings.some((r) => r.reduce((odd, [ax, az], i) => {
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
    if (contact(x, z, BODY) || within(x, z)) return false;
    if (shell === walls.length) return right - left <= 1 || bottom - top <= 1 ||
      (x >= left && x <= right && z >= top && z <= bottom);
    let inside = false;
    for (let i = shell; i < walls.length; i += 4) {
      const ax = walls[i], az = walls[i + 1], bx = walls[i + 2], bz = walls[i + 3];
      if ((az > z) !== (bz > z) && x < ax + (bx - ax) * (z - az) / (bz - az)) inside = !inside;
    }
    return inside;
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
