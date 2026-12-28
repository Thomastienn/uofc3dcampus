import assert from "node:assert/strict";
import { test } from "node:test";
import { Parts } from "../hall/parts.ts";
import { foodCourt } from "./foodCourt.ts";

type P = [number, number];
const obstacles = foodCourt.obstacles(4);

// props.json MSC/F02: the stair, the lifts and the doors round the hall (copied)
const points: [string, number, number][] = [
  ["stair 249Y", -118.37, -26.11], ["lift", -125.09, -18.62], ["lift", -107.32, -20.97],
  ["door", -99.5, -23.11], ["door", -96.03, -23.31], ["door", -92.9, -20.9], ["door", -121.06, -39.58], ["door", -116.36, -42.91],
  ["door", -119.61, -41.03], ["door", -111.82, -42.93], ["door", -110.64, -43.61], ["door", -108.84, -46.44], ["door", -89.5, -20.53],
];
// shop counters from props.json items: x, z, rot, w, d. The customer side is local +z (three.js rotation.y).
const counters: [number, number, number, number, number][] = [
  [-94.85, -30.04, 3.663, 1.42, 0.6], [-96.32, -29.31, 3.663, 1.84, 0.7], [-97.32, -28.62, 3.663, 0.58, 0.6], [-103.92, -24.8, 3.665, 4.7, 0.6],
  [-99.15, -27.55, 3.674, 1.85, 0.6], [-123.44, -32.74, 0.525, 3.6, 0.6], [-120.23, -34.98, 0.524, 3.6, 0.6], [-113.72, -38.66, 0.518, 7.35, 0.6],
];

/** Convex polygons as separating-axis tests: the overlap depth, or <= 0 when they only touch or are apart. */
function overlap(a: P[], b: P[]) {
  let depth = Infinity;
  for (const poly of [a, b]) poly.forEach(([x, z], i) => {
    const [nx, nz] = poly[(i + 1) % poly.length], ax = -(nz - z), az = nx - x, l = Math.hypot(ax, az);
    const range = (p: P[]) => p.map(([px, pz]) => (px * ax + pz * az) / l);
    const [ra, rb] = [range(a), range(b)];
    depth = Math.min(depth, Math.min(Math.max(...ra), Math.max(...rb)) - Math.max(Math.min(...ra), Math.min(...rb)));
  });
  return depth;
}
const box = (x: number, z: number, r: number): P[] => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
const frame = (x: number, z: number, rot: number, u0: number, u1: number, v0: number, v1: number): P[] => {
  const c = Math.cos(rot), s = Math.sin(rot), at = (u: number, v: number): P => [x + u * c + v * s, z - u * s + v * c];
  return [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
};

test("no obstacle covers the stair, a lift or a door", () => {
  for (const [name, x, z] of points) for (const o of obstacles) assert.ok(overlap(box(x, z, 0.3), o) <= 0, `${name} at ${x}, ${z}`);
});

test("2 m in front of every shop counter stay free", () => {
  for (const [x, z, rot, w, d] of counters) {
    const zone = frame(x, z, rot, -w / 2, w / 2, d / 2, d / 2 + 2);
    for (const o of obstacles) assert.ok(overlap(zone, o) <= 0, `counter at ${x}, ${z}`);
  }
});

test("obstacles do not overlap each other, nor the glass and rail lines of their own floor", () => {
  obstacles.forEach((a, i) => obstacles.slice(i + 1).forEach((b) => assert.ok(overlap(a, b) <= 0, `obstacles ${i} and a later one`)));
  // the lines are on floor 03, where nobody walks into the hall: the floor they are on has no obstacle
  for (const { floors, line } of foodCourt.edges) for (const f of floors) for (let i = 1; i < line.length; i++) for (let t = 0; t <= 1; t += 0.02) {
    const p: P = [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t];
    for (const o of foodCourt.obstacles(foodCourt.levels[f])) assert.ok(overlap(box(p[0], p[1], 0.01), o) <= 0, `edge at ${p}`);
  }
});

test("no tile lies over the stairwell down to floor 01", () => {
  const hole: P[] = [[-121, -24], [-117, -26.3], [-116.4, -25.2], [-120.4, -22.9]], over = (holes: P[][]) => {
    const s = new Parts();
    foodCourt.draw(s, new Parts(), 4, () => holes, true);
    let n = 0;
    for (let i = 0; i < s.pos.length; i += 9) {
      const at = [0, 3, 6].map((k): P => [s.pos[i + k], s.pos[i + k + 2]]);
      if ([1, 4, 7].every((k) => Math.abs(s.pos[i + k] - 4.035) < 0.01) && overlap(at, hole) > 0.01) n++;
    }
    return n;
  };
  assert.ok(over([]) > 0);
  assert.equal(over([hole]), 0);
});

test("only floor 02 has obstacles, and the plan's columns and stair are replaced there", () => {
  assert.equal(foodCourt.obstacles(8).length, 0);
  assert.ok(foodCourt.replaces!(-105.57, -33.48, 4) && foodCourt.replaces!(-118.4, -26.1, 4));
  assert.ok(!foodCourt.replaces!(-118.34, -26.11, 8), "floor 03's own stair stays");
});
