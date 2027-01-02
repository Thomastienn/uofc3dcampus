// Barriers drawn along their mapped line: fences, hedges, walls, speed bumps. Pure: build.ts calls them at bake time.
import * as THREE from "three";
import type { Point } from "../../../../../schema/floorplan";
import type { Batch } from "../../../geometry.ts";
import type { Terrain } from "../terrain.ts";
import { board, face, floor, shade, stretches, type Gap, type Way } from "./shapes.ts";

export const linear = (hex: number) => new THREE.Color(hex).toArray();
const PIECE = 2.5, POST = 0.1, RAIL = 0.09; // m: post spacing, post width, rail depth

/** Crossed posts, a top and a middle rail, standing on the ground. Where a road or path centre line crosses it, it stays open: the gate. */
export function fence(b: Batch, line: Point[], h: number, color: number, ground: Terrain, ways: Way[], gaps?: Gap[]) {
  const c = linear(color);
  const quad = (p: Point, q: Point, y0: number, y1: number) => { const gp = floor(ground, p), gq = floor(ground, q); board(b, p, q, gp + y0, gp + y1, gq + y0, gq + y1, c); };
  for (const [p, q] of stretches(line, PIECE, ways, gaps)) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l;
    for (const [x, z] of [p, q])
      for (const [dx, dz] of [[ux, uz], [-uz, ux]]) quad([x - (dx * POST) / 2, z - (dz * POST) / 2], [x + (dx * POST) / 2, z + (dz * POST) / 2], 0, h);
    for (const y of [h, h * 0.55]) quad(p, q, y - RAIL, y);
  }
}

/** Solid wall w m wide. h: its height, or null to hold back the ground: from its foot on the low side to the top of the high side. */
export function wall(b: Batch, line: Point[], h: number | null, w: number, color: number, ground: Terrain, ways: Way[], gaps?: Gap[]) {
  const c = linear(color);
  for (const [p, q] of stretches(line, PIECE, ways, gaps)) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l;
    const ys = ([x, z]: Point) => {
      const y = floor(ground, [x, z]);
      if (h !== null) return [y, y + h];
      const sides = [BACK, -BACK].map((k) => floor(ground, [x + nx * k, z + nz * k]));
      return [Math.min(...sides), Math.max(...sides, Math.min(...sides) + LOW)];
    };
    const [[p0, p1], [q0, q1]] = [ys(p), ys(q)], side = (k: number): [Point, Point] => [[p[0] + nx * k, p[1] + nz * k], [q[0] + nx * k, q[1] + nz * k]];
    const [[a, d], [e, f]] = [side(w / 2), side(-w / 2)];
    board(b, a, d, p0, p1, q0, q1, shade(c)), board(b, e, f, p0, p1, q0, q1, shade(c));
    board(b, a, e, p0, p1, p0, p1, shade(c, 0.85)), board(b, d, f, q0, q1, q0, q1, shade(c, 0.85));
    face(b, [[a[0], p1, a[1]], [d[0], q1, d[1]], [f[0], q1, f[1]], [e[0], p1, e[1]]], c);
  }
}
const BACK = 1.5, LOW = 0.4; // m: how far either side of a retaining wall its ground is read, the least wall drawn

/** 0..1, from where a bush stands, so a rebake grows the same hedge. */
const noise = (x: number, z: number, k: number) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const BUSH = 0.9, GREEN = [0x3c4c2d, 0x445434, 0x344328]; // m between a hedge's uneven bushes; its greens

/** Hedge about h m tall and w m wide: every bush its own height, width, lean and green, so no stretch repeats. On High it is the
 *  dark inside of the bushes that grow round it (planting.ts hedgerow), so it stays a little smaller than they are. */
export function hedge(b: Batch, line: Point[], h: number, w: number, ground: Terrain, ways: Way[], gaps?: Gap[]) {
  const greens = GREEN.map(linear), bushes = stretches(line, BUSH, ways, gaps);
  for (const [i, [p, q]] of bushes.entries()) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l;
    // foot, shoulder, crown, shoulder, foot across the hedge; both pieces at a joint read the same noise there
    const cut = ([x, z]: Point) => {
      const n = (k: number) => noise(Math.round(x * 50), Math.round(z * 50), k), y = floor(ground, [x, z]), half = (w / 2) * (0.6 + 0.5 * n(0)), top = h * (0.65 + 0.4 * n(1)), lean = (n(2) - 0.5) * 0.35 * w;
      return [[-half, 0], [-half * 0.85 + lean, top * (0.55 + 0.25 * n(3))], [lean, top], [half * 0.85 + lean, top * (0.55 + 0.25 * n(4))], [half, 0]]
        .map(([s, v]): [number, number, number] => [x + nx * s, y + v, z + nz * s]);
    };
    const a = cut(p), d = cut(q), green = greens[Math.floor(noise(p[0], p[1], 5) * GREEN.length)];
    for (let k = 0; k < 4; k++) face(b, [a[k], d[k], d[k + 1], a[k + 1]], shade(green, k === 0 || k === 3 ? 0.7 : 0.95));
    const ends = [...(bushes[i - 1]?.[1].join() === p.join() ? [] : [a]), ...(bushes[i + 1]?.[0].join() === q.join() ? [] : [d])];
    for (const e of ends) face(b, [e[0], e[1], e[3], e[4]], shade(green, 0.7)), face(b, [e[1], e[2], e[3], e[3]], shade(green, 0.7));
  }
}
