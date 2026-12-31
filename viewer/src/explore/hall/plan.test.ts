import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import type { BuiltFloor } from "../../campus/scene";
import { inside } from "../../geometry.ts";
import { partitions } from "../indoor/walking/partitions.ts";
import { corners, height, well, within } from "../stairs/wells.ts";
import { BASE, BASEMENT, FOOT_FLOOR, HALL_FLOOR, HALL_LEVELS, hallCut, hallFromC, obstacles, overRail, reshape, setBackFloor, STAIR, STAIR_SPACE } from "./plan.ts";

type P = [number, number];
const segments = (...rings: P[][]) => rings.flatMap((r) => r.flatMap(([x, z], i) => [x, z, ...r[(i + 1) % r.length]]));
// ENG floor 01 as the plan has it: the building outline, the old void east of the steps (data/ENG.json) and the walls of 122, 135 and 135Y.
const outline: P[] = [[-170, -284], [-110, -284], [-110, -262], [-170, -262]];
const oldVoid: P[] = [[-121.21, -281.86], [-138.24, -281.89], [-138.24, -279.94], [-126.53, -279.93], [-126.55, -271.08], [-118.9, -271.06],
  [-118.97, -271.43], [-119.36, -273.37], [-119.83, -275.55], [-120.28, -277.74], [-120.73, -279.93]];
const rooms = [-154.95, -281.96, -140.18, -281.93, -138.29, -271.11, -138.28, -278.29, -138.28, -278.29, -126.55, -278.29, -126.55, -271.08, -138.29, -271.11,
  -138.35, -279.93, -126.53, -279.92];
const plan = Float32Array.from([...rooms, ...segments(outline, oldVoid)]);
const shell = rooms.length;

function walk() {
  const { walls, shell: from } = reshape(plan, shell);
  const f = { walls, shell: from, group: new THREE.Group() } as unknown as BuiltFloor;
  return partitions(f, [], obstacles(0));
}

test("the rooms round 122 and 135 are gone and the void takes in the steps and the stair", () => {
  const { walls, shell: from } = reshape(plan, shell);
  assert.equal(from, 0);
  assert.ok(walls.length / 4 < plan.length / 4 + 4);
  const { clear } = walk();
  assert.ok(!clear(-132, -274), "on the steps");
  assert.ok(!clear(-132, -279.1), "on stair 135Y");
  assert.ok(clear(-147, -276), "in the court");
  assert.ok(clear(-139.2, -269), "in corridor 121Z");
});

test("the walker stops at the top step, cannot walk through a seat or column, and passes from 121Z into 122", () => {
  const { world, clear } = walk();
  assert.ok(Math.abs(world.move(-153.6, -276.3, 20, 0).x - (-138.28 - 0.255)) < 0.05, "stops at the top step");
  assert.ok(Math.abs(world.move(-153.6, -279.1, 20, 0).x - (-138.28 - 0.255)) < 0.05, "stops at the head of the stair");
  assert.ok(world.move(-146.4, -268, 0, 6).z > -271.4, "stops at a column");
  assert.ok(world.move(-141.6, -281, 0, 5).z < -276, "stops at a seat"); // booth at -141.6, -278.1
  assert.ok(!clear(-141.6, -278.1), "not inside a seat");
  const into = world.move(-139.2, -269, 0, -8);
  assert.ok(into.z < -276 && into.x === -139.2, "121Z into the court");
});

test("where the seats are not drawn, nothing is in the way there, but the columns are", () => {
  const blocked = (furnished: boolean, x: number, z: number) => obstacles(0, furnished).some((r) => inside([x, z], r));
  assert.ok(blocked(true, -141.6, -278.1) && !blocked(false, -141.6, -278.1), "a booth");
  const columns = obstacles(1); // a level without seats
  assert.deepEqual(obstacles(0, false), columns);
  assert.ok(columns.length > 2);
});

test("stair 135Y is the one stair of both floors it joins: B1 has its spot, opens its ceiling over it and ends its walls under it", () => {
  const b1 = JSON.parse(readFileSync(new URL("../../../../data/ENG.json", import.meta.url), "utf8")).floors.find((f: { id: string }) => f.id === FOOT_FLOOR);
  assert.equal(b1.spaces.find((s: { id: string }) => s.id === STAIR_SPACE)?.label, "35Y");
  const cut = hallCut(FOOT_FLOOR), { slopes, rise } = well(STAIR, FOOT_FLOOR, HALL_FLOOR, 4);
  assert.equal(HALL_LEVELS[HALL_FLOOR] - HALL_LEVELS[FOOT_FLOOR], rise);
  for (const s of slopes) {
    assert.ok(cut.inside(s.x, s.z), "the plan's own stair gives way there");
    for (const [x, z] of corners(s, -0.03)) {
      assert.ok(within(cut.open!, x, z), "open ceiling");
      assert.ok(cut.wallTop!(x, z) <= height(s, x, z)!, "no wall through it");
    }
  }
  assert.equal(cut.wallTop!(-150, -276), Infinity, "walls elsewhere stand as they are");
});

test("on B1 the steps are solid at their low end and the foot of the stair is free", () => {
  const blocked = (x: number, z: number) => obstacles(BASEMENT).some((r) => inside([x, z], r));
  assert.ok(blocked(-129, -275), "under the steps");
  for (const p of STAIR.runs!) assert.ok(!blocked(p.x, p.z), "on the stair");
  assert.ok(!blocked(BASE + 1, -275), "the floor before the steps");
});

test("floor 02 of block C ends behind the stone wall, and at the rail where its corridor is open", () => {
  // as the plan has it: the corridor from its link in the west to the end of the hall
  const ring: P[] = [[-126.43, -285.45], [-126.43, -281.84], [-147.94, -281.88], [-158.64, -281.94], [-158.64, -281.63], [-165, -281.65], [-165, -285.45]];
  const wall = [-158.74, -282.04, -147.94, -282.02], room = [-150, -285, -150, -290];
  const walls = Float32Array.from([...wall, ...room, ...segments(ring)]);
  const f = setBackFloor({ id: "ENC/F02", walls, areas: [{ kind: "corridor", ring }] } as unknown as BuiltFloor, 8), lines = f.walls!, open: number[] = [];
  for (let i = 0; i < lines.length; i += 4) {
    if (overRail(lines, i)) open.push(i);
    for (const k of [i, i + 2]) if (lines[k] > -157.6) assert.ok(lines[k + 1] < -282.399, "nothing in the hall");
    if (i > f.shell!) assert.deepEqual([...lines.subarray(i, i + 2)], [...lines.subarray(i - 2, i)], "still one closed outline");
  }
  assert.equal(open.length, 1, "open along the rail once");
  assert.ok(open[0] >= f.shell!, "and with no wall of the plan on it");
  const has = (x: number, z: number) => inside([x, z], f.areas![0].ring);
  assert.ok(has(-162, -281.7), "the link to the hall stays where it is");
  assert.ok(has(-150, -282.5) && !has(-150, -282.3) && !has(-140, -282.6));
});

test("floor 01 of block C keeps its openings to the court, and ends behind the stone wall by the pit", () => {
  const outer = [-133.13, -282.07, -135.1, -282.07, -135.1, -282.39, -138.19, -282.41, -143.23, -281.86, -145.23, -281.86];
  const { walls: w } = setBackFloor({ id: "ENC/F01", walls: Float32Array.from(outer) } as unknown as BuiltFloor, 0);
  assert.deepEqual([...w!.slice(-4)], [...Float32Array.from(outer.slice(-4))]);
  for (let i = 0; i < w!.length; i += 2) if (w![i] > -136.9) assert.ok(w![i + 1] < -282.69, "nothing in the hall");
});

test("block C's floor 02 draws the hall only while Engineering's is not there to", () => {
  assert.ok(hallFromC(["ENC/F02"]) && hallFromC(["ENB/F02", "ENC/F02"]));
  assert.ok(!hallFromC(["ENC/F02", "ENG/F02"]) && !hallFromC(["ENG/F02"]) && !hallFromC([]));
});
