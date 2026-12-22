import { test } from "node:test";
import assert from "node:assert/strict";
import type { BuiltFloor } from "../campus/scene";
import { advance, jump, player, stride, type World } from "./motion.ts";
import { partitions } from "./indoor/partitions.ts";
import { bakeFooting, footing } from "./footing.ts";
import { LAND } from "../map/ground/terrain.ts";

const origin = { x: 0, z: 0, bearing: 0 };
const open: World = { move: (x, z, dx, dz) => ({ x: x + dx, z: z + dz }), boom: () => 1 };

test("a stride ends exactly on its spot, at walking pace or faster", () => {
  const p = player(origin), to = { x: 0, z: -1 };
  let frames = 1;
  while (!stride(p, to, 1 / 60)) frames++;
  assert.deepEqual([p.x, p.z], [0, -1]);
  assert.equal(frames, Math.ceil(60 / 2.3));
  p.vz = -4.6;
  assert.ok(!stride(p, { x: 0, z: -2 }, 0.1) && Math.abs(p.z + 1.46) < 1e-9);
});

test("movement is camera relative, normalized diagonally, with keyboard and analog sprint", () => {
  function run(bearing: number, keys: string[], stick = origin) {
    const p = player({ ...origin, bearing });
    for (let i = 0; i < 60; i++) advance(p, open, new Set(keys), stick, 1/60, false);
    return p;
  }
  const forward = run(Math.PI / 2, ["KeyW"]);
  assert.ok(forward.x > 2 && Math.abs(forward.z) < 1e-6);
  const diag = run(0, ["KeyW", "KeyD"]);
  assert.ok(Math.abs(Math.hypot(diag.x, diag.z) - forward.x) < 1e-6);
  const fast = run(0, ["ShiftRight", "KeyW"]);
  assert.ok(fast.z < -5);
  assert.equal(fast.z, run(0, [], { ...origin, z: -1 }).z);
});

test("no second jump before landing and no step through a wall", () => {
  const p = player(origin), floor = partitions({ shell: 0 } as BuiltFloor, [], [[[-2, 2], [2, 2], [2, 2.1], [-2, 2.1]]]).world;
  jump(p);
  advance(p, floor, new Set(), origin, 0.1, true);
  assert.ok(p.lift > 0);
  const rising = p.vy;
  jump(p);
  assert.equal(p.vy, rising);
  for (let i = 0; i < 10; i++) advance(p, floor, new Set(), origin, 0.1, true);
  assert.equal(p.lift, 0);
  assert.equal(p.vy, 0);
  const end = floor.move(0, 0, 0.5, 4);
  assert.ok(end.z < 2 && end.z > 1.6 && end.x > 0.49);
});

test("the uppermost paving wins over grass regardless of tile order", () => {
  const triangle = (y: number) => ({ fillPos: [-1,y,-1, 2,y,-1, -1,y,2] });
  const data = bakeFooting([triangle(-0.05), triangle(-0.25)]);
  assert.equal(footing(data, 0, 0), -0.05);
  assert.equal(footing(data, 20, 20), LAND);
  assert.equal(footing(new Uint8Array(), 0, 0), -0.08);
});
