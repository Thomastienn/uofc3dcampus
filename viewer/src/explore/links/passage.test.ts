import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { BuiltFloor } from "../../campus/scene";
import { leadsBack, type Door } from "../doors.ts";
import { partitions } from "../indoor/walking/partitions.ts";
import { slabPlan } from "../indoor/surfaces/slabs.ts";
import { inside } from "../../geometry.ts";
import { world, type Way } from "./classify.ts";
import { triangles, without } from "../stairs/wells.ts";
import { across, bars, blind, breadth, extended, gone, hull, inWay, joints, meets, nudge, openings, rise } from "./passage.ts";

/** Out of the east wall of a floor 10 m square round (0, 0), 4 m wide, with 1 m between the plans. */
const way: Way = { kind: "open", x: 5.5, z: 0, ux: 1, uz: 0, step: 0, stretches: [{ t: [-2, 2], near: -0.5, far: 0.5, sides: [[-0.5, 0.5], [-0.5, 0.5]] }] };
const up: Way = { ...way, x: 5, step: 0.5, stretches: [{ t: [-2, 2], near: 0, far: 1, sides: [[0, 1], [0, 1]] }], slope: { on: "here", length: 2 } };
const outer = [-5, -5, 5, -5, 5, -5, 5, 5, 5, 5, -5, 5, -5, 5, -5, -5];
const floor = { id: "A/F01", walls: new Float32Array(outer), shell: 0, areas: [] } as unknown as BuiltFloor;
const walls = (w: Way[]) => partitions({ ...floor, walls: hull(floor.walls!, w), shell: 0 } as BuiltFloor, []).world;
const go = (w: Way[], z: number) => walls(w).move(3, z, 8, 0).x;

test("a walker goes out through the whole width, and no further than the soft light", () => {
  for (const z of [-1.7, 0, 1.7]) assert.ok(Math.abs(go([way], z) - (8 - 0.255)) < 0.02, `stops at ${go([way], z)}`);
  assert.ok(go([way], 2.5) < 4.75, "the wall beside it holds");
  assert.ok(Math.abs(walls([way]).move(6, 0, 0, 5).z - (2 - 0.255)) < 0.02, "and so do its sides");
});

test("a second wall behind the first is left out as well, as far as the way is clear", () => {
  const double = { ...floor, walls: new Float32Array([...outer, 4, -5, 4, 5]) } as BuiltFloor, through = (w: Way) => {
    const { x, z, rot, half, deep } = openings(w)[0], along = (4 - x) * Math.sin(rot) + (0 - z) * Math.cos(rot);
    return Math.abs(along) < deep! && half >= 2;
  };
  assert.ok(double.walls && !through(way) && through({ ...way, clear: [1.6, 0] }));
});

test("an outline that ends before its corridor does not stop anyone", () => {
  assert.ok(go([{ ...way, x: 6, stretches: [{ ...way.stretches[0], near: 0.2 }] }], 0) > 7);
});

test("the next floor is walked past the line, within the way", () => {
  assert.ok(!across(way, { x: 5.5, z: 0 }) && across(way, { x: 5.7, z: 1.9 }) && !across(way, { x: 5.7, z: 2.5 }));
  assert.ok(inWay(way, 5, 1) && !inWay(way, 5, 2.4) && !inWay(way, 3, 0));
});

test("a step is climbed along the slope, from both sides to the same height", () => {
  assert.equal(rise([up], { x: 2.9, z: 0 }), 0);
  assert.equal(rise([up], { x: 4, z: 0 }), 0.25);
  assert.equal(rise([up], { x: 5.1, z: 0 }), 0.5);
  assert.deepEqual(gone([up]).floor, []);
  assert.equal(gone([up]).ceiling.length, 1);
  assert.equal(gone([{ ...up, step: -0.5 }]).floor.length, 1);
});

test("where the plans overlap each floor ends at the line, and the strip of a wall left out is floor", () => {
  const lap: Way = { ...way, x: 5, stretches: [{ t: [-2, 2], near: 0.6, far: -0.6, sides: [[0.6, -0.6], [0.6, -0.6]] }] };
  assert.deepEqual(gone([lap]).floor.map((ring) => ring.map(([x]) => x)), [[5, 5, 5.7, 5.7]]);
  assert.deepEqual(gone([lap]).ceiling, gone([lap]).floor);
  assert.deepEqual(gone([way]).floor, []);
  const [area] = extended(floor, [{ ...lap, clear: [1.4, 0] }]).f.areas!;
  assert.deepEqual([Math.min(...area.ring.map(([x]) => x)), Math.max(...area.ring.map(([x]) => x))].map((x) => Math.round(x * 100) / 100), [3.52, 5]);
});

test("the gap is part of the floor, and a wall with a building behind it is told apart", () => {
  const { f, solid, from } = extended(floor, [way], [5, -4, 5, -3]);
  assert.equal(f.areas!.length, 1);
  assert.equal(f.shell, 8, "a wall at each side of the gap, before the outer ones");
  const behind = Array.from({ length: f.walls!.length / 4 }, (_, i) => i * 4).filter((i) => solid(i));
  assert.deepEqual(behind.map((i) => [...f.walls!.subarray(i, i + 4)]), [[5, -4, 5, -3]]);
  assert.equal(from(behind[0]), 4);
  const odd = { ...floor, walls: new Float32Array([0.1, 0.7, 9.3, 0.7, 9.3, 0.7, 9.3, 3.3, 9.3, 3.3, 0.1, 0.7]) }, w = extended(odd, [], [1, 0.7, 2, 0.7, 9.3, 1, 9.3, 2]).f.walls!;
  for (let i = 0; i < w.length; i += 4) assert.deepEqual([w[i + 2], w[i + 3]], [w[(i + 4) % w.length], w[(i + 5) % w.length]], "the outline stays closed");
  const [[[x]]] = blind({ walls: f.walls!, shell: f.shell!, from: Array.from({ length: f.walls!.length / 4 }, (_, i) => i * 4) }, solid);
  assert.ok(x > 5.02, "drawn just outside the plan's line");
});

test("a hole is cut out of a floor to the millimetre", () => {
  const area = (list: number[][][]) => list.reduce((s, [a, b, c]) => s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, 0);
  const slab: [number, number][][] = [[[0, 0], [4, 0], [4, 4]], [[0, 0], [4, 4], [0, 4]]];
  for (const hole of [[[1, 1], [2, 1], [2, 3], [1, 3]], [[1, 3], [2, 3], [2, 1], [1, 1]]] as [number, number][][]) assert.ok(Math.abs(area(triangles(without(slab, [hole]))) - 14) < 1e-9);
  assert.ok(Math.abs(area(triangles(without(slab, [[[9, 9], [10, 9], [10, 10]]]))) - 16) < 1e-9);
});

const door = (from: string, to: string | undefined, w?: Way): Door => ({ floor: from, to, way: w, at: { x: 6, z: 0 }, inner: { x: 4, z: 0 }, out: { x: 1, z: 0 } });
test("two links through one opening are one way, and an exit drawn in it is none", () => {
  const list = joints([door("A/F01", "B/F01", way), door("A/F01", "B/F01", { ...way }), door("A/F01", "C/F01", { ...way, kind: "shut" }), door("A/F01", undefined)]);
  assert.equal(list.length, 1);
  assert.ok(meets(list[0], { door: door("B/F01", "A/F01"), way: { ...way, ux: -1 } }));
  assert.ok(bars(list[0], door("A/F01", undefined)) && !bars(list[0], { ...door("A/F01", undefined), at: { x: 5, z: 4 } }));
});

test("what was read by eye at a spot is about the nearest of the links between its two floors", async () => {
  const { factOf } = await import("../../../bake/linkPlans.ts");
  const at = (d: Door, z: number): Door => ({ ...d, at: { x: 6, z }, inner: { x: 4, z } });
  const doors = [at(door("A/F01", "B/F01"), 0), at(door("A/F01", "B/F01"), 2.7), at(door("A/F01", "C/F01"), 2)];
  const facts = [{ floors: ["B/F01", "A/F01"], at: [5, 0.4] as [number, number], width: 1 }, { floors: ["A/F01", "B/F01"], at: [5, 3] as [number, number], width: 2 }];
  assert.deepEqual(doors.map((d) => factOf(d, doors, facts)?.width), [1, 2, undefined]);
  assert.equal(factOf(doors[1], doors, facts.slice(0, 1)), undefined, "a fact about the other one is none about it");
  assert.equal(factOf(doors[1], doors, [{ floors: ["A/F01", "B/F01"], width: 3 }])?.width, 3, "without a spot it is about them all");
});

const DATA = new URL("../../../../data/", import.meta.url), ready = existsSync(new URL("doors.json", DATA)) && existsSync(new URL("bin/MSC.floors.bin", DATA)) && existsSync(new URL("graph/MSC.json", DATA));
const within = (rings: [number, number][][], p: [number, number]) => rings.some((r) => inside(p, r));
const AWAY = /^(HMRB|HSC|HRIC|TRW)\//; // Foothills: not the main campus, and the plans of HMRB and HSC do not fit each other everywhere
test("every link of the main campus is walked through from corridor to corridor, both ways", { skip: !ready && "no baked data" }, async () => {
  const { findWays, partyWalls, plans } = await import("../../../bake/linkPlans.ts"), { walker } = await import("../../../bake/linkWalk.ts");
  const doors: Door[] = JSON.parse(readFileSync(new URL("doors.json", DATA), "utf8")).map(({ way: _, ...d }: Door) => d), p = plans();
  findWays(p, doors);
  const links = doors.filter((d) => d.to && !AWAY.test(d.floor)), walk = walker(p, doors);
  for (const d of links) {
    const name = `${d.floor} to ${d.to}`, back = doors.find((o) => leadsBack(d, o))!, [j] = joints([d]), [k] = joints([back]);
    assert.ok(d.way, `${name}: nothing known`);
    assert.notEqual(d.way.kind, "shut", `${name}: no way indoors`);
    assert.notDeepEqual(nudge(d.floor.split("/")[0]), nudge(d.to!.split("/")[0]), `${name}: both drawn in one place`);
    assert.ok(meets(j, k), `${name}: the two sides do not meet`);
    assert.equal(walk(d), null, name);
    // a lower floor's ceiling past the line hangs at head height in the next building
    const { f } = p.floor(d.floor), ways = joints(links.filter((o) => o.floor === d.floor)).map((o) => o.way), [t0, t1] = breadth(j.way);
    if (j.way.step < 0.35 || f.shell === f.walls!.length) continue;
    const { walls, shell } = extended(f, ways).f, slab = slabPlan(walls!, shell!).triangles, cut = gone(ways).ceiling;
    let hung = 0;
    for (let s = 0.5; s < 6; s += 0.5) for (let t = t0 + 0.25; t < t1; t += 0.5) if (within(slab, world(j.way, t, s)) && !within(cut, world(j.way, t, s))) hung += 0.25;
    assert.ok(hung < 1, `${name}: ${hung} m2 of its ceiling hang there`);
  }
  const party = partyWalls(p), area = (f: BuiltFloor) => slabPlan(f.walls!, f.shell!).triangles.reduce((s, [a, b, c]) => s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, 0);
  for (const [id, list] of Object.entries(party)) {
    const { f } = p.floor(id);
    if (f.shell! < f.walls!.length) assert.ok(Math.abs(area(f) - area(extended(f, [], list).f)) < 1, `${id}: its slab changes`);
  }
});
