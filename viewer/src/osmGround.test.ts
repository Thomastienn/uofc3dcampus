import assert from "node:assert/strict";
import { test } from "node:test";
import { bakeOsmGround, project, ribbon, scatter } from "./osmGround.ts";

test("project puts the layout origin at 0,0 with x east and z south", () => {
  assert.deepEqual(project([51.078, -114.13]).map((v) => v + 0), [0, 0]); // + 0: -0 to 0
  const [x, z] = project([51.079, -114.129]); // north-east of the origin
  assert.ok(x > 60 && x < 80 && z < -100 && z > -120);
});

test("ribbon covers a segment with one quad and rounds both ends", () => {
  const r = ribbon([[0, 0], [10, 0]], 4);
  assert.equal(r.length, 3);
  assert.deepEqual(r[0].map(([x, z]) => [x, Math.abs(z)]), [[0, 2], [10, 2], [10, 2], [0, 2]]);
});

test("scatter keeps trees out of holes", () => {
  const sq = (o: number, s: number): [number, number][] => [[o, o], [o + s, o], [o + s, o + s], [o, o + s]];
  const pts = scatter([sq(0, 100), sq(30, 40)], 10);
  assert.ok(pts.length > 40);
  assert.ok(pts.every(([x, z]) => x >= 0 && x <= 100 && z >= 0 && z <= 100));
  assert.ok(pts.every(([x, z]) => !(x > 30 && x < 70 && z > 30 && z < 70)));
});

test("bakeOsmGround splits far features into separate tiles", () => {
  const sq = (lat: number, lon: number) => [[lat, lon], [lat, lon + 1e-4], [lat + 1e-4, lon + 1e-4], [lat, lon]];
  const { tiles, trees } = bakeOsmGround({
    areas: [{ kind: "grass", rings: [sq(51.078, -114.13)] }, { kind: "water", rings: [sq(51.2, -114.13)] }],
    lines: [{ kind: "road", highway: "service", line: [[51.078, -114.13], [51.078, -114.129]] }],
    trees: [[51.078, -114.13]],
  });
  assert.equal(tiles.length, 2);
  assert.ok(tiles.every((b) => b.fillPos.length > 0));
  assert.deepEqual(trees.map((v) => v + 0), [0, 0]);
});
