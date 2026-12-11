import assert from "node:assert/strict";
import { test } from "node:test";
import { terrain, type TerrainFile } from "../map/ground/terrain.ts";
import { bottomEdges, bottomGap, columnMin, grade, joinFloor, unmarkedClimb, type P3 } from "./groundAudit.ts";

// 3 x 3 lattice points at x, z = 5, 15, 25; a 2 m bump in the middle, flat 0 elsewhere: the 4 triangles around it
const file: TerrainFile = {
  datumM: 1100, x0: 0, z0: 0, step: 20, nx: 2, nz: 2, buildings: {},
  tin: { x0: 5, z0: 5, step: 10, n: 2, w: 2, h: 2, v: [0, 0, 0, 2, 0, 0, 2, 2, 0, 0, 2, 0, 1, 1, 20], t: [1, 0, 4, 2, 1, 4, 3, 2, 4, 0, 3, 4] },
};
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

// a wall from x = 0 to 4 along z = 0.5: skirt bottom at y = -1, a ground-floor seam at y = 0, top at 3
const wall = { pos: [0, -1, 0.5, 4, -1, 0.5, 0, 0, 0.5, 4, 0, 0.5, 0, 3, 0.5, 4, 3, 0.5], tris: [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4] };

test("columnMin is the lowest model geometry in the 3 x 3 cells around a point, Infinity away from the model", () => {
  const under = columnMin([wall], [10, 2, 20]); // placed at x + 10, y + 2, z + 20
  assert.equal(under(12, 20.5), 1);
  assert.equal(under(14.9, 21.9), 1); // cells x 13-15, z 20-22 still hold the wall end
  assert.equal(under(12, 22.5), Infinity);
  assert.equal(under(16, 20.5), Infinity); // last wall sample at x = 14 sits in cell 14, two cells away
});

test("bottomGap with columnMin drops a mid-wall seam: the bottom is the skirt under it", () => {
  const seam: [P3, P3][] = [[[0, 0, 0.5], [4, 0, 0.5]]], flat = () => -0.5;
  assert.equal(bottomGap(seam, 0, flat).float, 0.5); // the seam alone reads as floating
  assert.equal(bottomGap(seam, 0, flat, columnMin([wall], [0, 0, 0])).float, -0.5);
});

test("bottomEdges keeps only edges at the model bottom, once each, placed in the world", () => {
  // wall without the skirt: bottom at local 0, top at 3; the diagonal and top edges are not bottom edges
  const quad = { pos: wall.pos.slice(6), tris: [0, 1, 2, 1, 3, 2] };
  assert.deepEqual(bottomEdges(quad, [10, 2, 20], 0), [[[10, 2, 20.5], [14, 2, 20.5]]]);
  // the same wall lifted 5 m (lowest vertex above local 0): its own bottom is the footprint
  const lifted = { ...quad, pos: quad.pos.map((v, i) => (i % 3 === 1 ? v + 5 : v)) };
  assert.deepEqual(bottomEdges(lifted, [0, 0, 0], 5), [[[0, 5, 0.5], [4, 5, 0.5]]]);
  // with the skirt, everything up to local 0 + 0.1 m counts (skirt and seam), each edge once
  assert.equal(bottomEdges(wall, [0, 0, 0], -1).length, 5);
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
