import { test } from "node:test";
import assert from "node:assert/strict";
import type { NavGraph, NavNode } from "../../../schema/floorplan";
import { collisions } from "./collision.ts";
import { blocks, findDoors, indoorSide, outdoorSide, pushes, type Door } from "./doors.ts";
import { partitions } from "./indoor/walking/partitions.ts";
import * as THREE from "three";

const node = (id: string, kind: NavNode["kind"], x: number, z: number): NavNode =>
  ({ id, kind, floorId: id.slice(0, id.lastIndexOf("/")), point: [x, z] });
const edge = (from: string, to: string, kind: "walk" | "building_link" | "stair" = "walk") => ({ from, to, kind, meters: 1, accessible: true });
// Building A (x -5..5, z -5..5) has a door facing north (-z), a link east to floor 2 of B, a stair both share and an elevator that opens on B.
const a: NavGraph = { nodes: [node("A/F01/hall", "corridor", 0, 0), node("A/F01/exit", "exit", 0, -5), node("A/F01/link", "corridor", 4, 0), node("A/F01/car", "elevator", 4, 3), node("A/F01/car door", "door", 5, 3)],
  edges: [edge("A/F01/hall", "A/F01/exit"), edge("A/F01/car", "A/F01/car door")] };
const b: NavGraph = { nodes: [node("B/F02/link", "corridor", 7, 0)], edges: [] };
const campus: NavGraph = { nodes: [node("outdoor/w1", "outdoor", 0, -12)],
  edges: [edge("A/F01/exit", "outdoor/w1"), edge("A/F01/link", "B/F02/link", "building_link"), edge("A/F01/hall", "B/F02/link", "stair"), edge("A/F01/car door", "B/F02/link", "building_link")] };
const doors = findDoors(campus, [a, b], () => undefined);
const out = doors.find((d) => !d.to)!;

const walls = new Float32Array([-5, -5, 5, -5, 5, -5, 5, 5, 5, 5, -5, 5, -5, 5, -5, -5]);
const f = { id: "A/F01", group: new THREE.Group(), level: "1", y: 0, order: 1, x: { mpp: 1, origin: [0, 0] as [number, number] },
  region: [-5, -5, 5, 5] as [number, number, number, number], rooms: [], walls, shell: 0 };
const nav = { ...partitions(f, []), land: () => ({ x: 0, z: 0, bearing: 0 }) };

const open = (...[, , , , far]: number[]) => far;
/** Walk at a threshold's door until it opens, or give up. */
function walk(world: { move: typeof nav.world.move }, t: ReturnType<typeof indoorSide>) {
  let p = { x: t.x, z: t.z };
  for (let i = 0; i < 50; i++) {
    if (pushes(t, p, t.ux, t.uz)) return true;
    p = world.move(p.x, p.z, t.ux * 0.04, t.uz * 0.04);
  }
  return false;
}

test("doors come from the exits, and a link is a door on both floors, a shared stair or elevator none", () => {
  assert.equal(doors.length, 3);
  assert.deepEqual(out, { floor: "A/F01", at: { x: 0, z: -5 }, out: { x: 0, z: -1 }, inner: { x: 0, z: 0 } } satisfies Door);
  assert.deepEqual(doors.filter((d) => d.to).map((d) => [d.floor, d.to]), [["A/F01", "B/F02"], ["B/F02", "A/F01"]]);
});

test("a link that bends on its way is the same door as one that goes straight", () => {
  const bends = [node("A/F01/j0", "connector", 5, 1), node("A/F01/j1", "connector", 5, 2), node("B/F02/j2", "connector", 6, 2)];
  const way = ["A/F01/link", ...bends.map((n) => n.id), "B/F02/link"].map((id, i, all) => edge(id, all[i + 1], i === 2 ? "building_link" : "walk")).slice(0, -1);
  const bent = { nodes: [...campus.nodes, ...bends], edges: campus.edges.flatMap((e) => (e.kind === "building_link" && e.from === "A/F01/link" ? way : [e])) };
  assert.deepEqual(findDoors(bent, [a, b], () => undefined), doors);
});

test("a door opens when walked into from either side, not when passed or left", () => {
  const t = indoorSide(nav, out);
  assert.ok(Math.abs(t.x) < 1e-6 && t.z < -3.5 && nav.clear(t.x, t.z), "lands at the door");
  assert.ok(Math.abs(Math.abs(t.bearing) - Math.PI) < 1e-6, "facing in");
  assert.ok(walk(nav.world, t));
  assert.ok(pushes(t, t, 0, -1), "also from a landing that already touches the wall");
  const p = nav.world.move(t.x, t.z, 0, -3);
  assert.ok(!pushes(t, p, 1, 0) && !pushes(t, p, 0, 1) && !pushes(t, p, 0, 0));
  assert.ok(!pushes(t, { x: 2, z: p.z }, 0, -1), "a wall beside the door is a wall");
});

test("an outside door right before a link is in its way, one beside it or facing elsewhere is not", () => {
  const link: Door = { ...out, at: { x: 0, z: -7.3 }, to: "B/F01" };
  assert.ok(blocks(out, link));
  assert.ok(!blocks({ ...out, at: { x: 2.9, z: -5 } }, link));
  assert.ok(!blocks({ ...out, out: { x: 1, z: 0 } }, link));
  assert.ok(!blocks({ ...out, at: { x: 0, z: -8 } }, link));
});

test("a door under a canopy gets its way opened on the outdoor map", () => {
  const roof = (south: number) => collisions((tri) => { tri("A", -9, south, 9, south, 9, 5); tri("A", -9, south, -9, 5, 9, 5); });
  const flush = outdoorSide(roof(-5), out, open)!;
  assert.ok(flush.z < -5.4 && flush.z > -7 && walk(roof(-5), flush));
  const world = roof(-11);
  assert.ok(!world.clear(0, -7));
  const deep = outdoorSide(world, out, open)!;
  assert.ok(Math.abs(deep.z + 6.4) < 0.1 && world.clear(0, -7) && !world.clear(4, -7) && walk(world, deep));
  const walled = roof(-11), front = outdoorSide(walled, out, () => 3)!; // a wall 3 m in under the roof
  assert.ok(front.z < -9 && front.z > -10 && !walled.clear(0, -7) && walk(walled, front));
});
