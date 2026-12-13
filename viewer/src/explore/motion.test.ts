import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, jump, player, phase as open, stride } from "./motion.ts";
import { furniture } from "./rooms/furniture.ts";
import { bakeFooting, footing } from "./footing.ts";

const origin = { x: 0, z: 0, bearing: 0 };

test("a stride ends exactly on its spot, at walking pace or faster", () => {
  const p = player(origin), to = { x: 0, z: -1 };
  let frames = 1;
  while (!stride(p, to, 1 / 60)) frames++;
  assert.deepEqual([p.x, p.z], [0, -1]);
  assert.equal(frames, Math.ceil(60 / 2.3));
  p.vz = -4.6;
  assert.ok(!stride(p, { x: 0, z: -2 }, 0.1) && Math.abs(p.z + 1.46) < 1e-9);
});

test("phase movement passes through fixtures", () => {
  const p = player(origin);
  for (let i = 0; i < 60; i++) advance(p, open, new Set(["KeyW"]), origin, 1/60, true);
  assert.ok(p.z < -2);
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
  const p = player(origin), floor = furniture();
  floor.block(0, 2, 4, 0.03);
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
  const data = bakeFooting([triangle(-0.75), triangle(-0.95)]);
  assert.equal(footing(data, 0, 0), -0.75);
  assert.equal(footing(data, 20, 20), -1);
  assert.equal(footing(new Uint8Array(), 0, 0), -0.78);
});
