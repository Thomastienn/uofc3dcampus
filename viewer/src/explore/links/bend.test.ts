import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { latLonToWorld } from "../../campus/model.ts";
import { bend, bent } from "./bend.ts";
import { fall, turned, type Way } from "./classify.ts";
import { rise } from "./passage.ts";

/** A corridor along x that is 1 m up at x = 0, where it meets the next building, and level from x = 10 on; 4 m wide. */
const way: Way = { kind: "open", x: 0, z: 0, ux: -1, uz: 0, step: 1, stretches: [{ t: [-2, 2], near: 0, far: 0, sides: [[0, 0], [0, 0]] }],
  grade: { on: "here", from: [0, 0], to: [10, 0], ring: [[-3, -2], [12, -2], [12, 2], [-3, 2]] } };
const corners = (g: THREE.BufferGeometry) => Array.from({ length: g.attributes.position.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, i));
const slab = (x0: number, x1: number, z0: number, z1: number) => new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);

test("a sloping floor falls evenly over its length, and both buildings give the same height", () => {
  assert.deepEqual([-2, 0, 5, 10, 11].map((x) => rise([way], { x, z: 0 })), [1, 1, 0.5, 0, 0]);
  assert.equal(rise([way], { x: 5, z: 3 }), 0, "a room beside it is level");
  const back = turned(way);
  for (const x of [0.1, 0.5, 1.5]) assert.ok(Math.abs(rise([back], { x, z: 0 }) + 1 - rise([way], { x, z: 0 })) < 1e-9);
});

test("a slab wider and longer than the slope is cut to it: moved within, untouched beside", () => {
  const g = bent(slab(-1, 20, -6, 6), way)!, inner = corners(g).filter((p) => Math.abs(p.z) < 1.99);
  for (const p of inner) assert.ok(Math.abs(p.y - fall(way, p.x, p.z)) < 1e-5);
  for (const p of corners(g).filter((p) => Math.abs(p.z) > 2.01)) assert.ok(Math.abs(p.y) < 1e-6);
  assert.equal(g.attributes.uv.count, g.attributes.position.count);
  assert.equal(bent(slab(30, 40, -1, 1), way), null, "what the slope does not reach stays as it is");
});

test("the wall beside it reaches from the lower floor to the higher ceiling, whatever its scale", () => {
  const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 2.2, 10, -1, 2.2, 10, 1, 2.2, 0, -1, 2.2, 10, 1, 2.2, 0, 1, 2.2], 3)));
  m.position.y = m.scale.y = 1.6; // 0 to 3.2 m
  bend([m], [way]);
  m.updateMatrix();
  const end = corners(m.geometry).map((p) => p.applyMatrix4(m.matrix)).filter((p) => p.x < 0.01).map((p) => +p.y.toFixed(3));
  assert.deepEqual([Math.min(...end), Math.max(...end)], [0, 4.2]);
});

test("each slope OpenStreetMap surveyed starts and ends where it has it, and every one is no steeper than a ramp may be", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8"));
  const ways = new Map<string, { line: [number, number][]; tags: Record<string, string> }>(read("osm_all.json").elements.map((e: { osm: string }) => [e.osm, e]));
  const base = read("terrain.json").buildings, graded = read("links_manual.json").links.filter((l: { grade?: object }) => l.grade);
  assert.ok(graded.length);
  for (const { floors, grade: { osm, from, to } } of graded) {
    if (osm) { // the other is read off the LiDAR ground beside it
      const { line, tags } = ways.get(osm)!, ends = [line[0], line.at(-1)!].map(([lat, lon]) => latLonToWorld(lat, lon));
      assert.ok(tags.incline && tags.indoor === "yes" && tags.highway === "footway", osm);
      for (const p of [from, to]) assert.ok(Math.min(...ends.map(([x, z]) => Math.hypot(x - p[0], z - p[1]))) < 1.7, `${osm} ends off ${p}`);
    }
    const [a, b] = floors.map((f: string) => base[f.split("/")[0]]);
    assert.ok(Math.abs(a - b) / Math.hypot(to[0] - from[0], to[1] - from[1]) < 1 / 9.9, `${floors} is too steep`);
  }
});

test("lines the plan draws across a surveyed slope are no ramps there; those in the rooms beside it and on other floors stay", async () => {
  const { sloped } = await import("../../../bake/linkPlans.ts");
  assert.ok(sloped("ICT/F01", -64, -257.6), "half way between ICT and ENA");
  assert.ok(!sloped("ICT/F01", -65, -253.7), "4 m beside it");
  assert.ok(!sloped("ICT/F02", -64, -257.6));
});
