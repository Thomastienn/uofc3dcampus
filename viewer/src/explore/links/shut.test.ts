import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { leadsBack, pushes, toward, wallSide, type Door, type Threshold } from "../doors.ts";
import { opened, partitions, reveals } from "../indoor/walking/partitions.ts";
import { linkAt } from "./shut.ts";

/** A floor 10 m square round (x, 0): one inner wall, then the outer ones from index 4 on. */
function square(id: string, x: number) {
  const walls = new Float32Array([x - 5, -2, x - 4, -2, x - 5, -5, x + 5, -5, x + 5, -5, x + 5, 5, x + 5, 5, x - 5, 5, x - 5, 5, x - 5, -5]);
  const nav = partitions({ id, group: new THREE.Group(), level: "1", y: 0, order: 1, x: { mpp: 1, origin: [0, 0] },
    region: [x - 5, -5, x + 5, 5], rooms: [], walls, shell: 4 } as Parameters<typeof partitions>[0], []);
  return { walls, nav };
}
const a = square("A/F01", 0), b = square("B/F01", 10.4);
const landing = (door: Door, x: number, ux: number): Threshold => ({ door, x, z: 0, ux, uz: 0, bearing: 0 });
const east: Door = { floor: "A/F01", at: { x: 7, z: 0 }, out: { x: 1, z: 0 }, inner: { x: 3, z: 0 }, to: "B/F01" };
const west: Door = { floor: "B/F01", at: { x: 3, z: 0 }, out: { x: -1, z: 0 }, inner: { x: 7, z: 0 }, to: "A/F01" };
const near = (v: number, w: number) => assert.ok(Math.abs(v - w) < 1e-4, `${v} is not ${w}`);

test("shut doors stand in the outer wall ahead of their landing, from both sides", () => {
  const l = linkAt(landing(east, 4.4, 1), "B", a.walls, 4, a.nav.world), r = linkAt(landing(west, 6, -1), "A", b.walls, 4, b.nav.world);
  near(l.x, 5), near(l.z, 0), near(l.ux, 1), near(r.x, 5.4), near(r.ux, -1);
  assert.ok(leadsBack(east, west) && !leadsBack(east, east) && !leadsBack(east, { ...west, inner: { x: 7, z: 4 } }));
});

test("an opening is cut out of the wall it stands in, and the other walls stay", () => {
  const { gap } = linkAt(landing(east, 4.4, 1), "B", a.walls, 4, a.nav.world), o = opened(a.walls, 4, [gap]);
  assert.equal(o.shell, 4);
  assert.deepEqual(o.from, [0, 4, 8, 8, 12, 16]);
  near(o.walls[11], -gap.half), near(o.walls[13], gap.half);
  assert.equal(opened(a.walls, a.walls.length, []).shell, a.walls.length, "a plan without outer walls has none left either");
});

test("an opening leaves no scrap of a wall that stands alone, only one that another wall meets", () => {
  const gap = { x: 0, z: 0, rot: 0, half: 1 }, wall = [-3, 0, 1.2, 0], left = (...walls: number[]) => opened(new Float32Array(walls), walls.length, [gap]).from;
  assert.deepEqual(left(...wall), [0]);
  assert.deepEqual(left(...wall, 1.2, 0, 1.2, 3), [0, 0, 4]);
});

test("a wider opening takes the walls across it, not one along its side; and a cut wall gets an end from face to face", () => {
  const gap = { x: 0, z: 0, rot: 0, half: 1, wide: 0.4, deep: 1 }, faces = [-3, 0, 3, 0, -3, 0.2, 3, 0.2], along = [1.2, -0.8, 1.2, 0.8];
  const { walls } = opened(new Float32Array([...faces, ...along]), 12, [gap]);
  assert.deepEqual([...walls].map((v) => Math.round(v * 10) / 10), [-3, 0, -1.4, 0, 1.4, 0, 3, 0, -3, 0.2, -1.4, 0.2, 1.4, 0.2, 3, 0.2, ...along]);
  assert.deepEqual(reveals(walls, [gap]).map((r) => r.flat().map((v) => Math.round(v * 10) / 10 + 0)), [[-1.4, 0, -1.4, 0.2], [1.4, 0, 1.4, 0.2]]);
});

test("ends along the shared wall go through it square, others are left alone", () => {
  // the next building lies south of A's wall at z 5, and both ends of the link were drawn just past it
  const along: Door = { floor: "A/F01", at: { x: 0.5, z: 5.8 }, out: { x: 1, z: 0 }, inner: { x: -0.5, z: 5.8 }, to: "B/F01" };
  const t = wallSide(a.nav, along, a.walls, 4)!;
  near(t.x, 0), near(t.z, 4.31), near(t.ux, 0), near(t.uz, 1);
  assert.equal(wallSide(a.nav, east, a.walls, 4), null);
});

test("a step sideways or back does not head for the door", () => {
  const t = landing(east, 4.4, 1);
  assert.ok(toward(t, 1, 0) && toward(t, 1, 1) && !toward(t, 0, 1) && !toward(t, -1, 0) && !toward(t, 0, 0));
  assert.ok(pushes(t, { x: 4.5, z: 0 }, 1, 0) && !pushes(t, { x: 4.5, z: 0 }, 0, 1));
});
