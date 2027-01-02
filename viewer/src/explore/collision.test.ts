import { test } from "node:test";
import assert from "node:assert/strict";
import { collisions } from "./collision.ts";
import { advance, jump, player } from "./motion.ts";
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
  assert.ok(p.x > x0 && p.x < x0 + 1.2);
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

test("walking along a wall that is not square to the map keeps its pace", () => {
  for (const deg of [0, 5, 17, 30, 45]) {
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), at = (x: number, z: number): [number, number] => [x * c - z * s, x * s + z * c];
    const [a, b, d, e] = [at(0, 0), at(60, 0), at(60, -20), at(0, -20)];
    const slanted = collisions((f) => { f("A", ...a, ...b, ...d); f("A", ...a, ...d, ...e); });
    let [x, z] = at(5, 1);
    const off: number[] = [], [dx, dz] = at(0.05, -0.025); // half as much into the wall as along it
    for (let i = 0; i < 600; i++) ({ x, z } = slanted.move(x, z, dx, dz)), i > 60 && off.push(z * c - x * s);
    assert.ok(x * c + z * s > 5 + 0.9 * 30, `${deg} degrees: ${x * c + z * s - 5} m along it`);
    assert.ok(Math.min(...off) > 0.4 && Math.max(...off) < 0.65, `${deg} degrees: ${Math.min(...off)} to ${Math.max(...off)} m off it`);
  }
});

test("a low wall is stepped over, jumped onto or walked round by its height, and a building behind it still stops one", () => {
  const box = (f: (code: string, ...at: [number, number, number, number, number, number]) => void, z0: number, z1: number) => (f("A", -20, z0, 20, z0, 20, z1), f("A", -20, z0, -20, z1, 20, z1));
  const reach = (cm: number, leap: boolean) => {
    const w = collisions((f) => { box(f, -4, -2); box(f, -12, -10); });
    w.lower(w.covered((_, z) => z > -5).flatMap((v, i, all) => (i % 2 ? [] : [v, all[i + 1], cm])));
    const p = player({ x: 0, z: 0, bearing: 0 });
    let top = 0;
    for (let i = 0; i < 240; i++) {
      if (leap && p.z < -1) jump(p);
      advance(p, w, new Set(["KeyW"]), { x: 0, z: 0 }, 1 / 60, false, w);
      top = Math.max(top, p.y);
    }
    return { z: p.z, top, y: p.y };
  };
  for (const [cm, leap] of [[30, false], [50, true], [100, true]] as const) {
    const r = reach(cm, leap);
    assert.ok(Math.abs(r.top - cm / 100) < 1e-9 && r.y === 0 && r.z < -9 && r.z > -10, `${cm} cm: ${JSON.stringify(r)}`);
  }
  assert.ok(reach(50, false).z > -2.1, "a knee-high wall is not walked up");
  assert.ok(reach(130, true).z > -2.1, "what is too high for a jump stops it");
});

test("the ground under a roof is walked once it is uncovered, and the map keeps the roof", () => {
  const w = collisions((f) => { f("A", 0, -10, 10, -10, 10, 10); f("A", 0, -10, 0, 10, 10, 10); });
  assert.ok(w.move(5, -12, 0, 24).z < -10);
  w.uncover(w.covered((x) => x > 3 && x < 7));
  assert.ok(w.move(5, -12, 0, 24).z > 11.9, "through the passage");
  assert.ok(w.move(1, -12, 0, 24).z < -10, "not beside it");
  const { grid: g } = w;
  assert.ok(g.cells[Math.floor((0 - g.z0) / g.step) * g.w + Math.floor((5 - g.x0) / g.step)]);
});
