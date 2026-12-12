import { test } from "node:test";
import assert from "node:assert/strict";
import { collisions } from "./collision.ts";
import { spawn } from "./spawn.ts";

const world = collisions((f) => {
  f("A", 0, -10, 1, -10, 1, 10);
  f("A", 0, -10, 0, 10, 1, 10);
  f("BR_A_B", 1, 0, 8, -5, 8, 5);
}, [{ id: "B", entry: { center: [10, 0], size: [4, 4], status: "placed" } }]);

test("long frames cannot tunnel through a thin building, and diagonal movement slides along it", () => {
  const p = world.move(-2, 0, 8, 4);
  assert.ok(world.clear(p.x, p.z) && p.x < 0 && p.x > -1);
  assert.ok(Math.abs(p.z - 4) < 1e-6);
  assert.ok(world.move(p.x, p.z, -2, 0).x < -2);
});

test("a missing building keeps its layout box, elevated bridges stay walkable, and the map has edges", () => {
  assert.ok(!world.clear(10, 0));
  assert.ok(world.clear(5, 0));
  const { x0 } = world.grid;
  const p = world.move(x0 + 3, 0, -6, 0);
  assert.ok(p.x > x0 && p.x < x0 + 1);
});

test("the boom hits a wall even when the camera would end beyond it", () => {
  const t = world.boom(-3, 0, 6, 0);
  assert.ok(t < 0.5 && t > 0.4);
  assert.equal(world.boom(-3, 0, -6, 0), 1);
});

test("spawn faces the destination from a path, avoiding walls and allowing for missing path data", () => {
  const target = { x: 10, z: 0 };
  const s = spawn(world, target, [{ hw: "footway", w: 2, pts: [10, 0, 10, 30] }]);
  assert.equal(s.x, 10);
  assert.ok(s.z > 2 && s.z <= 30 && s.bearing === 0);
  const p = spawn(world, target, []);
  assert.ok(world.clear(p.x, p.z) && Math.hypot(p.x - 10, p.z) < 25);
  assert.deepEqual(spawn(world, { x: -4000, z: 4000 }), spawn(world));
});
