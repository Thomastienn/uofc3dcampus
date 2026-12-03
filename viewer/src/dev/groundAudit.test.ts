import assert from "node:assert/strict";
import { test } from "node:test";
import { terrain, type TerrainFile } from "../map/terrain.ts";
import { bottomGap, grade, joinFloor, unmarkedClimb } from "./groundAudit.ts";

// 3 x 3 grid points at x, z = 5, 15, 25; a 2 m bump in the middle, flat 0 elsewhere
const file: TerrainFile = { datumM: 1100, x0: 0, z0: 0, step: 10, nx: 3, nz: 3, buildings: {}, heights: [0, 0, 0, 0, 20, 0, 0, 0, 0] };
const ground = terrain(file).y;

test("bottomGap finds the bump between the ends of a wall, not only at its corners", () => {
  // a wall bottom at y = 0.5 from (5, 15) to (25, 15): its ends float 0.5 m, the bump at x = 15 is 1.5 m over it
  const r = bottomGap([[[5, 0.5, 15], [25, 0.5, 15]]], 0.5, ground);
  assert.equal(r.float, 0.5);
  assert.equal(r.sink, 1.5);
  assert.deepEqual(r.sinkAt, [15, 15]);
});

test("bottomGap measures sink from the floor plane, so a skirt below the floor is not counted as sunk", () => {
  const r = bottomGap([[[5, -1, 5], [25, -1, 5]]], 0, ground); // skirt 1 m under a floor at 0 on flat ground
  assert.equal(r.float, -1);
  assert.equal(r.sink, 0);
});

test("grade is rise over run, a vertical step is Infinity", () => {
  assert.equal(grade(-2, 16), 0.125);
  assert.equal(grade(0.3, 0), Infinity);
  assert.equal(grade(0, 0), 0);
});

test("joinFloor reads the floor number at the start of a bridge's joins text", () => {
  assert.equal(joinFloor("CHE", "02 (OSM level=1)"), "CHE/F02");
  assert.equal(joinFloor("SH", "2 (meets the SH model's wall mid-storey)"), "SH/F02");
  assert.equal(joinFloor("AB", "N tip of the parkade"), null);
});

test("unmarkedClimb flags a climb past the flag with no rise or still step-free, not a marked one or a small one", () => {
  assert.equal(unmarkedClimb({ accessible: true }, 4.6, 0.5), true); // no rise recorded
  assert.equal(unmarkedClimb({ accessible: true, rise: -4.6 }, -4.6, 0.5), true); // rise recorded, but step-free
  assert.equal(unmarkedClimb({ accessible: false, rise: -4.6 }, -4.6, 0.5), false);
  assert.equal(unmarkedClimb({ accessible: true, rise: 0.3 }, 0.3, 0.5), false);
  assert.equal(unmarkedClimb({ accessible: true }, 0.5 + 1e-9, 0.5), false); // float noise at the flag
});
