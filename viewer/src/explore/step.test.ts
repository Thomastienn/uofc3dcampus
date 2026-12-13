import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera } from "three";
import type { Built, BuiltFloor, CampusScene } from "../campus/scene";
import { buildingAt, destination, inside } from "./places.ts";
import { aim, along, glide } from "./step.ts";
import { player } from "./motion.ts";

const grid = { x0: -2, z0: -3, w: 4, h: 5, cells: new Uint8Array(20), codes: ["", "MS", "ST"], step: 1 };
grid.cells[6] = 1;
grid.cells[2] = 2;

test("a tap follows the camera and hits only the first building, with no wrap at a map edge", () => {
  const cam = new PerspectiveCamera(70, 1, 0.1, 550);
  cam.position.set(0, 1.62, 0);
  const d = aim(cam, 0, cam.position, 0.5, 0.5, false);
  assert.equal(d.x, 0);
  assert.equal(d.z, -12);
  assert.equal(along(grid, cam.position, d, d.reach), "MS");
  assert.equal(along(grid, cam.position, d, 0.8), undefined);
  assert.equal(buildingAt(grid, { x: 2, z: -3 }), undefined);
  assert.equal(buildingAt(grid, { x: 0, z: -4 }), undefined);
  cam.rotation.y = -Math.PI / 2;
  const turn = aim(cam, 0, cam.position, 0.5, 0.5, true);
  assert.ok(Math.abs(turn.x - 6) < 1e-8);
});

test("even an instant step respects collision results", () => {
  const p = player({ x: 4, z: 3, bearing: 0 });
  const step = glide({ x: 4, z: -10 }, true);
  assert.equal(step(p, { move: (x, z, dx, dz) => ({ x: x + dx, z: Math.max(0, z + dz) }), boom: () => 1 }), false);
  assert.equal(p.x, 8);
  assert.equal(p.z, 0);
});

test("teleport chooses grade or the selected room on its own floor and skips off-campus results", () => {
  const floors = [{ id: "MS/B1", y: -4 }, { id: "MS/F01", y: 0 }, { id: "MS/F02", y: 4 }] as BuiltFloor[];
  const b = { id: "MS", floors } as Built;
  const campus = { get: () => b, resolve: () => [b, floors[2], ["211", 23, -31, "room"]] } as unknown as CampusScene;
  assert.deepEqual(destination(campus, grid, { id: b.id, name: "Math", sub: "MS" }), inside(b, "MS/F01"));
  const room = { b: "MS", bName: "Math", f: "MS/F02", level: "02", room: "211" };
  assert.deepEqual(destination(campus, grid, room), inside(b, room.f, { x: 23, z: -31 }, "211"));
  assert.equal(inside(b, "MS/F07"), undefined);
  assert.equal(inside({ ...b, id: "HSC" }), undefined);
  assert.equal(destination(campus, grid, { kind: "lot", x: 4, z: 6, name: "Lot", sub: "" }), undefined);
});
