import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../../schema/floorplan";
import { partitions } from "./partitions.ts";
import { joined, strays } from "./strays.ts";

const box = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const walls = (r: Point[]) => Float32Array.from(r.flatMap((p, i) => [...p, ...r[(i + 1) % r.length]]));

test("a bridge drawn past the outline is walked into, and not out of", () => {
  const outer = walls(box(0, 0, 20, 20)), bridge = box(20.3, 8, 40, 12);
  const areas = [{ kind: "corridor", ring: box(1, 8, 19.8, 12) }, { kind: "corridor", ring: bridge }, { kind: "room", label: "9", ring: box(0, 30, 9, 40) }] as Parameters<typeof strays>[0];
  assert.deepEqual(strays(areas, outer), [bridge]);
  const hull = joined(outer, [bridge]), { world } = partitions({ walls: hull, shell: 0 } as Parameters<typeof partitions>[0], []);
  assert.ok(world.move(15, 10, 15, 0).x > 29.9);
  assert.ok(world.move(30, 10, 0, 5).z < 12);
  assert.ok(world.move(30, 10, 15, 0).x < 40);
  assert.ok(world.move(15, 5, 10, 0).x < 20);
});

test("one can start on a bridge past the outline, and nowhere else out there", () => {
  const f = { walls: walls(box(0, 0, 20, 20)), shell: 0 } as Parameters<typeof partitions>[0], { clear } = partitions(f, [], [], [box(20.3, 8, 40, 12)]);
  assert.ok(clear(10, 10) && clear(30, 10));
  assert.ok(!clear(30, 15));
});
