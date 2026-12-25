import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../../schema/floorplan";
import { inside } from "../../../geometry.ts";
import { opened, partitions } from "./partitions.ts";
import { joined, mouths, sills, strays } from "./strays.ts";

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

test("no wall is drawn where a hall goes on past the outline, and all of it is beside that", () => {
  const outer = walls(box(0, 0, 20, 20)), hall = { kind: "corridor", ring: box(1, 8, 20, 12) }, bridge = { kind: "corridor", ring: box(20, 8, 40, 12) }, room = { kind: "room", label: "9", ring: box(1, 1, 20, 7.9) };
  const east = (areas: object[]) => [...opened(outer, 0, [], mouths(areas as Parameters<typeof mouths>[0], outer)).walls].flatMap((x, i, w) => (i % 4 === 0 && x > 19.9 && w[i + 2] > 19.9 ? [[w[i + 1], w[i + 3]].map((v) => Math.round(v))] : []));
  assert.deepEqual(east([hall, bridge, room]), [[0, 8], [12, 20]]);
  assert.deepEqual(east([hall, room]), [[0, 20]], "nothing goes on there");
  assert.deepEqual(east([room, { ...bridge, ring: box(20, 1, 40, 7) }]), [[0, 20]], "a room keeps its wall to a bridge beside it");
});

test("a step in the outline across such a hall goes too, and floor lies under all of it", () => {
  const stepped = walls([[0, 0], [20, 0], [20, 10], [20.2, 10], [20.2, 20], [0, 20]]), areas = [{ kind: "corridor", ring: box(1, 8, 20, 12) }, { kind: "corridor", ring: box(20.3, 8, 40, 12) }] as Parameters<typeof mouths>[0];
  const at = mouths(areas, stepped), left = [...opened(stepped, 0, [], at).walls];
  for (let i = 0; i < left.length; i += 4) assert.ok(left[i] < 19.9 || left[i + 1] <= 8.05 || left[i + 1] >= 11.95 || left[i + 3] <= 8.05, `a wall at ${left.slice(i, i + 4)}`);
  for (const z of [8.5, 10, 11.5]) assert.ok(sills(at).some((r) => inside([20.25, z], r)), `no floor at ${z}`);
});

test("one can start on a bridge past the outline, and nowhere else out there", () => {
  const f = { walls: walls(box(0, 0, 20, 20)), shell: 0 } as Parameters<typeof partitions>[0], { clear } = partitions(f, [], [], [box(20.3, 8, 40, 12)]);
  assert.ok(clear(10, 10) && clear(30, 10));
  assert.ok(!clear(30, 15));
});
