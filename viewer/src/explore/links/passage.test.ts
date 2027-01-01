import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { scanWalls } from "../../../bake/scanWalls.ts";
import { SHELL_H } from "../../campus/building.ts";
import type { BuiltFloor } from "../../campus/scene";
import { indoorSide, leadsBack, pushes, type Door } from "../doors.ts";
import { inside } from "../../geometry.ts";
import { terrain } from "../../map/ground/terrain.ts";
import { navigation } from "../indoor/walking/navigation.ts";
import { partitions } from "../indoor/walking/partitions.ts";
import { slabPlan } from "../indoor/surfaces/slabs.ts";
import { local, turned, world, type Way } from "./classify.ts";
import { triangles, without } from "../stairs/wells.ts";
import { across, atEnd, bars, blind, breadth, extended, gone, hull, inWay, joints, leaves, meets, nudge, open, openings, rise, storeys } from "./passage.ts";

/** Out of the east wall of a floor 10 m square round (0, 0), 4 m wide, with 1 m between the plans. */
const way: Way = { kind: "open", x: 5.5, z: 0, ux: 1, uz: 0, step: 0, stretches: [{ t: [-2, 2], near: -0.5, far: 0.5, sides: [[-0.5, 0.5], [-0.5, 0.5]] }] };
const up: Way = { ...way, x: 5, step: 0.5, stretches: [{ t: [-2, 2], near: 0, far: 1, sides: [[0, 1], [0, 1]] }], slope: { on: "here", length: 2 } };
const outer = [-5, -5, 5, -5, 5, -5, 5, 5, 5, 5, -5, 5, -5, 5, -5, -5];
const floor = { id: "A/F01", walls: new Float32Array(outer), shell: 0, areas: [] } as unknown as BuiltFloor;
const walls = (w: Way[]) => partitions({ ...floor, walls: hull(floor.walls!, w), shell: 0 } as BuiltFloor, []).world;
const go = (w: Way[], z: number) => walls(w).move(3, z, 8, 0).x;

test("a scan's box and walls stop where the building a link joins to it begins, and stay everywhere else", () => {
  const box = ([x0, z0, x1, z1]: number[]): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  // a scan with a hall from x = 0 to 10, a line it draws 12 to 14 m out, and beside it a plan whose hall runs from x = 11 to 20
  const scan = { id: "MTH/F2", walls: new Float32Array([0, 0, 10, 0, 0, 5, 10, 5, 12, 2, 14, 2]), shell: 12, areas: [{ kind: "corridor", ring: box([0, 0, 10, 5]) }] };
  const plan = { id: "SH/F02", walls: new Float32Array([11, 0, 20, 0]), shell: 0, areas: [{ kind: "corridor", ring: box([11, -9, 20, 9]) }] };
  const p = { all: () => [scan.id, plan.id], floor: (id: string) => ({ f: id === scan.id ? scan : plan }) } as unknown as Parameters<typeof scanWalls>[0];
  const cut = (doors: object[]) => scanWalls(p, doors as Door[]);
  assert.deepEqual(cut([]), { "MTH/F2": [] }, "without a link the two are never seen together");
  const all = cut([{ floor: "MTH/F2", to: "SH/F02" }])["MTH/F2"], xs = all.filter((_, i) => i % 2 === 0);
  assert.deepEqual(all.slice(0, 4), [12, 2, 14, 2]);
  assert.equal(all.length, 16, "and the three sides of the box that reach there");
  assert.ok(Math.min(...xs) > 10.5, `the scan's own hall lost a wall at ${Math.min(...xs)}`);
});

test("whoever pushes against the end of a scan that is not drawn goes on into the next building", () => {
  const past = [5, -2, 5, 3, 1, -5, 1, 0]; // a stretch of its box, and one of its inner walls
  assert.ok(atEnd(outer, past, { x: 4.74, z: 0 }));
  assert.ok(!atEnd(outer, past, { x: 4.74, z: 4 }), "where the box is drawn it is a wall");
  assert.ok(!atEnd(outer, past, { x: 1.1, z: -2 }), "an inner wall is no end");
  assert.ok(!atEnd(outer, [], { x: 4.74, z: 0 }));
});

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

test("a room both plans draw is left to the other building as far as it goes on each side, from both", () => {
  const room: Way = { ...way, x: 5, trim: [3, 0], aside: [1, 4] }, back = turned({ ...room, trim: [0, 3] });
  const wide = (w: Way) => { const zs = gone([w]).floor[0].map(([, z]) => z); return [Math.min(...zs), Math.max(...zs)]; };
  assert.deepEqual(wide(room), [-6, 3], "t runs against z there");
  assert.deepEqual(wide(back), [-6, 3]);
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

test("whoever walks at a link from anywhere in the hall before it goes through or stops: never onto what is left to the other building at another height", { skip: !ready && "no baked data" }, async () => {
  const { plans } = await import("../../../bake/linkPlans.ts"), p = plans();
  const doors: Door[] = JSON.parse(readFileSync(new URL("doors.json", DATA), "utf8")), off: string[] = [];
  for (const d of doors) {
    const w = d.way;
    if (!w?.trim?.[0] || Math.abs(w.step) < 0.35 || AWAY.test(d.floor)) continue;
    const { f, graph } = p.floor(d.floor), ways = joints(doors.filter((o) => o.floor === d.floor)).map((j) => j.way);
    const { hull } = navigation(extended(f, ways).f, graph, undefined, ways), [left] = gone([{ ...w, slope: undefined }]).floor, [t0, t1] = breadth(w);
    for (let t = t0 - 6; t <= t1 + 6; t += 0.5) {
      const [x, z] = world(w, t, -2), at = { x, z };
      if (!f.areas!.some((a) => a.kind === "corridor" && inside([x, z], a.ring)) || inside([x, z], left)) continue;
      for (let k = 0; k < 80 && !ways.some((o) => across(o, at)); k++) {
        Object.assign(at, hull.move(at.x, at.z, 0.07 * w.ux, 0.07 * w.uz));
        if (!inside([at.x, at.z], left) || local(w, at.x, at.z)[1] < 0.35) continue;
        off.push(`${d.floor} to ${d.to}: from ${x.toFixed(1)}, ${z.toFixed(1)}`);
        break;
      }
    }
  }
  assert.deepEqual(off, []);
});

test("whoever walks into the way to the next building does not go out by a door beside it, and every outside door still opens", { skip: !ready && "no baked data" }, async () => {
  const { plans } = await import("../../../bake/linkPlans.ts"), p = plans(), thrown = new Set<string>(), closed: string[] = [];
  const crosses = (w: Way, a: [number, number], b: [number, number]) => {
    const [t0, s0] = local(w, ...a), [t1, s1] = local(w, ...b), t = t0 - s0 * (t1 - t0) / (s1 - s0);
    return s0 < 0 && s1 > s0 && w.stretches.some((r) => t > r.t[0] && t < r.t[1]);
  };
  let tried = 0;
  const doors: Door[] = JSON.parse(readFileSync(new URL("doors.json", DATA), "utf8"));
  for (const id of new Set(doors.filter((d) => open(d) && !AWAY.test(d.floor)).map((d) => d.floor))) {
    const { f, graph } = p.floor(id), ways = joints(doors.filter((o) => o.floor === id)), plan = extended(f, ways.map((j) => j.way)).f;
    const nav = navigation(plan, graph, undefined, ways.map((j) => j.way)), exits = doors.filter((d) => d.floor === id && !d.to).map((d) => indoorSide(nav, d));
    // from wherever the straight line to a door, and on through it, leads into no way, walking at it opens it
    for (const e of exits) for (let a = -4; a <= 4; a += 0.5) for (let b = -4; b <= 4; b += 0.5) {
      const x = e.x + a, z = e.z + b, { x: u, z: v } = e.door.at, l = Math.hypot(u - x, v - z), dx = (u - x) / l, dz = (v - z) / l, at = { x, z };
      if (!nav.clear(x, z) || ways.some((w) => bars(w, e.door) || crosses(w.way, [x, z], [u, v]))) continue;
      for (let k = 0; k < 90 && !ways.some((o) => across(o.way, at)); k++) {
        Object.assign(at, nav.hull.move(at.x, at.z, 0.07 * dx, 0.07 * dz));
        if (!pushes(e, at, dx, dz)) continue;
        tried++;
        if (!leaves(ways, e.door, at, dx, dz)) closed.push(`${id} at ${u}, ${v}: from ${x.toFixed(1)}, ${z.toFixed(1)}`);
        break;
      }
    }
    for (const { way: w, door } of ways) for (const r of w.stretches) for (let t0 = r.t[0] - 3; t0 <= r.t[1] + 3; t0 += 0.5) for (let t1 = r.t[0] + 0.4; t1 <= r.t[1] - 0.4; t1 += 0.4) {
      const [x, z] = world(w, t0, -3), [u, v] = world(w, t1, 0), l = Math.hypot(u - x, v - z), dx = (u - x) / l, dz = (v - z) / l, at = { x, z };
      if (!nav.clear(x, z) || dx * w.ux + dz * w.uz < 0.7) continue;
      for (let k = 0; k < 90; k++) {
        Object.assign(at, nav.hull.move(at.x, at.z, 0.07 * dx, 0.07 * dz));
        if (ways.some((o) => across(o.way, at))) break; // the app asks this first
        const out = exits.find((e) => pushes(e, at, dx, dz) && leaves(ways, e.door, at, dx, dz));
        if (!out) continue;
        thrown.add(`${id} to ${door.to}: out by the door at ${out.door.at.x}, ${out.door.at.z}`);
        break;
      }
    }
  }
  assert.deepEqual([...thrown], []);
  assert.ok(tried > 1000, `${tried} walks at a door`);
  assert.deepEqual(closed, []);
});

test("a room two linked floors draw at different heights, with a door to outside, is on the floor as high as the ground there", { skip: !ready && "no baked data" }, async () => {
  const { plans } = await import("../../../bake/linkPlans.ts"), p = plans(), land = terrain(JSON.parse(readFileSync(new URL("terrain.json", DATA), "utf8")));
  const doors: Door[] = JSON.parse(readFileSync(new URL("doors.json", DATA), "utf8")), off: string[] = [];
  for (const o of doors) for (const to of o.to ? [] : new Set(doors.filter((d) => d.floor === o.floor && d.to).map((d) => d.to!))) {
    const own = p.floor(o.floor), other = p.floor(to), ground = land.y(o.at.x + 2 * o.out.x, o.at.z + 2 * o.out.z);
    if (![own, other].every(({ f }) => f.areas?.some((a) => a.kind && inside([o.inner.x, o.inner.z], a.ring)))) continue;
    if (Math.abs(ground - own.y) > Math.abs(ground - other.y) + 0.35) off.push(`the door of ${o.floor} at ${o.at.x}, ${o.at.z} is ${to}'s`);
  }
  assert.deepEqual(off, []);
});

test("on the main campus no outline stops a walk the graph makes from hall to hall", { skip: !ready && "no baked data" }, async () => {
  const { plans } = await import("../../../bake/linkPlans.ts"), p = plans(), stopped: string[] = [];
  for (const id of p.all()) {
    const { f, graph } = p.floor(id);
    if (!f.walls?.length || AWAY.test(id)) continue;
    const { hull } = navigation(f, graph), halls = (f.areas ?? []).filter((a) => a.kind === "corridor"), at = new Map(graph.nodes.flatMap((n) => n.floorId === id && halls.some((a) => inside(n.point, a.ring)) ? [[n.id, n.point] as const] : []));
    for (const e of graph.edges) {
      const [a, b] = [at.get(e.from), at.get(e.to)];
      if (e.kind !== "walk" || !a || !b) continue;
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2), q = { x: a[0], z: a[1] };
      for (let k = 1; k <= n; k++) Object.assign(q, hull.move(q.x, q.z, a[0] + (b[0] - a[0]) * k / n - q.x, a[1] + (b[1] - a[1]) * k / n - q.z));
      if (Math.hypot(q.x - b[0], q.z - b[1]) > 0.4) stopped.push(`${id} ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
    }
  }
  assert.deepEqual(stopped, []);
});

test("a floor takes its storey out of the outside models, and its high halls up to their top", () => {
  const cut = storeys({ f: floor, pit: [], ways: [], high: [{ ring: [[0, 0], [4, 0], [4, 4]], low: 3.5, high: 8 }] }, 100);
  assert.deepEqual(cut.map((s) => [s.id, s.low, s.high]), [["A/F01", 99.7, 100 + SHELL_H], ["A/F01 high 0", 103.5, 108]]);
  assert.deepEqual([...cut[1].outline], [0, 0, 4, 0, 4, 0, 4, 4, 4, 4, 0, 0]);
});
