// The line round each building seen from straight above, for the flat 2D map (camera/flat.ts), where no shade tells a building from the one it
// touches. Worked out from the plain city's own triangles. Pure (no DOM).
import * as THREE from "three";
import { paced, type Steps } from "../../paced.ts";
import { under } from "../modes/territory.ts";
import type { Block } from "./shapes.ts";

/** m: a cell of the grid that says where the building is, and how far to each side of an edge that is asked. */
const CELL = 0.5;
/** m: an edge that is only partly on the outline is cut into pieces of about this. */
const PIECE = 1.5;
/** m: shorter edges are ornament. */
const SHORT = 0.3;
/** m the line stands over its building's highest point: its own roof never hides it, a higher building does. */
const UP = 0.1;

/** The line round a building's triangles (`index`: three corner numbers each, into `pos`): x and z of both ends of each piece. */
export function outline(pos: ArrayLike<number>, index: ArrayLike<number>): number[] {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < index.length; i++) {
    const x = pos[3 * index[i]], z = pos[3 * index[i] + 2];
    (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (z0 = Math.min(z0, z)), (z1 = Math.max(z1, z));
  }
  (x0 -= 2 * CELL), (z0 -= 2 * CELL);
  const w = Math.ceil((x1 - x0) / CELL) + 3, h = Math.ceil((z1 - z0) / CELL) + 3, roof = new Uint8Array(w * h), drawn = new Uint8Array(w * h);
  const u = (i: number) => (pos[3 * i] - x0) / CELL, v = (i: number) => (pos[3 * i + 2] - z0) / CELL, cell = (x: number, z: number) => Math.floor((z - z0) / CELL) * w + Math.floor((x - x0) / CELL);
  // corners over each other are one spot from above, so an edge is one however many heights it is at. sides: 1 or 2 with the building on one side of it, 3 on both
  const spots = new Map<number, number>(), edges = new Map<number, { a: number; b: number; sides: number }>();
  const spot = (i: number) => {
    const at = Math.round((pos[3 * i] - x0) * 100) * 2 ** 20 + Math.round((pos[3 * i + 2] - z0) * 100);
    return spots.get(at) ?? (spots.set(at, spots.size), spots.size - 1);
  };
  const mark = (i: number) => void (roof[i] = 1);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    const area = (u(b) - u(a)) * (v(c) - v(a)) - (v(b) - v(a)) * (u(c) - u(a));
    if (Math.abs(area) < 0.004) continue; // a wall, seen from above
    under(w, h, mark, u(a), v(a), u(b), v(b), u(c), v(c));
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const i = spot(p), j = spot(q), key = Math.min(i, j) * 2 ** 20 + Math.max(i, j), side = i < j === area > 0 ? 1 : 2, e = edges.get(key);
      if (e) e.sides |= side;
      else edges.set(key, { a: p, b: q, sides: side });
    }
  }
  const out: number[] = [], long = [...edges.values()].filter((e) => e.sides < 3).map(({ a, b }) => ({ a, b, l: CELL * Math.hypot(u(b) - u(a), v(b) - v(a)) }));
  // the longest first: what runs along a line already there is left out
  for (const { a, b, l } of long.filter((e) => e.l > SHORT).sort((p, q) => q.l - p.l)) {
    const ax = pos[3 * a], az = pos[3 * a + 2], dx = pos[3 * b] - ax, dz = pos[3 * b + 2] - az;
    const n = Math.ceil(l / PIECE), nx = (-dz / l) * CELL, nz = (dx / l) * CELL, fresh: number[] = [];
    let from = -1;
    for (let k = 0; k <= n; k++) {
      const s = (k + 0.5) / n, x = ax + dx * s, z = az + dz * s, here = cell(x, z);
      const on = k < n && !drawn[here] && roof[cell(x + nx, z + nz)] !== roof[cell(x - nx, z - nz)];
      if (on) fresh.push(here), from < 0 && (from = k);
      else if (from >= 0) {
        for (const e of [from / n, k / n]) out.push(ax + dx * e, az + dz * e);
        from = -1;
      }
    }
    for (const i of fresh) for (const d of [-w, -1, 0, 1, w]) drawn[i + d] = 1;
  }
  return out;
}

/** A building of the plain city: its shape's number, where its model stands, and how it shows (exterior.ts). */
interface Standing { i: number; x: number; y: number; z: number; e: { visible: boolean; cut: boolean; grown?: number } }

/** Draws the outlines of the buildings that show; one cut open has its floor's own walls for that. */
export function outlines(scene: THREE.Scene, redraw: () => void) {
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x8b9cb3 }));
  lines.name = "outlines";
  lines.frustumCulled = lines.visible = false;
  lines.renderOrder = -1; // after the buildings (-2) and before the ground: over its own roof, under a higher one
  let walls: Block | undefined, here: Standing[] = [], made: number[] | undefined, stale = false;
  /** Fills made, the number of corners up to the end of each building's line; a building is a pause. */
  function* make({ index, pos, ranges, bounds, tops }: Block, here: Standing[]): Steps<void> {
    const all: number[] = [], ends: number[] = [];
    for (const { i, x, y, z } of here) {
      const start = ranges[4 * i + 2], line = outline(pos, index.subarray(start, start + (tops?.[i] ?? ranges[4 * i + 3])));
      for (let k = 0; k < line.length; k += 2) all.push(x + line[k], y + bounds[7 * i + 4] + UP, z + line[k + 1]);
      ends.push(all.length / 3);
      yield;
    }
    lines.geometry.dispose();
    lines.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(all, 3));
    made = ends;
    stale = true;
    scene.add(lines);
    redraw();
  }
  return {
    /** The plain city stands anew. */
    of: (block: Block, standing: Standing[]) => void ((walls = block), (here = standing), (made = undefined)),
    /** A building came or went. */
    changed: () => void (stale = true),
    /** Before each render. */
    frame(flat: boolean) {
      if (flat && walls) void paced(make(walls, here), {}, "outlines"), (walls = undefined);
      lines.visible = flat && !!made;
      if (!lines.visible || !stale) return;
      stale = false;
      const index: number[] = [];
      here.forEach(({ e }, k) => { if ((e.visible && !e.cut) || e.grown !== undefined) for (let c = k ? made![k - 1] : 0; c < made![k]; c++) index.push(c); });
      lines.geometry.setIndex(index);
    },
  };
}
