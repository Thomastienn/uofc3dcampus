import assert from "node:assert/strict";
import { test } from "node:test";
import { hedgerow, leafOf, mergeTrees, plantRow, scatter, type Top } from "./planting.ts";

const rows = ({ trees }: { trees: number[] }) => Array.from({ length: trees.length / 4 }, (_, i) => trees.slice(4 * i, 4 * i + 4));

test("scatter keeps trees out of holes", () => {
  const sq = (o: number, s: number): [number, number][] => [[o, o], [o + s, o], [o + s, o + s], [o, o + s]];
  const pts = scatter([sq(0, 100), sq(30, 40)], 10);
  assert.ok(pts.length > 40);
  assert.ok(pts.every(([x, z]) => x >= 0 && x <= 100 && z >= 0 && z <= 100));
  assert.ok(pts.every(([x, z]) => !(x > 30 && x < 70 && z > 30 && z < 70)));
});

test("mergeTrees keeps LiDAR tops, OSM trees off them, and guessed trees only outside the LiDAR's reach", () => {
  const merged = mergeTrees([[1, 1, ""], [50, 50, "b"]], [[20, 20, ""], [500, 500, ""]], [[0, 0, 12, "c"], [100, 100, 8, "b"]]);
  assert.deepEqual(merged.kinds, ["", "c", "b"]);
  assert.deepEqual(rows(merged), [[0, 0, 12, 1], [100, 100, 8, 2], [50, 50, 0, 2], [500, 500, 0, 0]]);
});

test("a mapped leaf type beats the LiDAR's guess, never a city record's species", () => {
  const tops: Top[] = [[0, 0, 9, "c"], [10, 0, 9, "green_ash"], [20, 0, 9, "c"], [20, 30, 9, "c"]];
  const kinds = (m: ReturnType<typeof mergeTrees>) => rows(m).map((r) => m.kinds[r[3]]);
  assert.deepEqual(kinds(mergeTrees([[1, 0, "b"], [10, 1, "c"]], [], tops)), ["b", "green_ash", "c", "c"]);
  assert.deepEqual(kinds(mergeTrees([], [], tops, [{ line: [[0, 1], [25, 1]], kind: "b" }])), ["b", "green_ash", "b", "c"]);
  assert.equal(leafOf({ leaf_type: "mixed" }), "");
});

test("a planted row follows its line without an even beat", () => {
  const line: [number, number][] = [[0, 0], [100, 0], [100, 100]];
  const row = plantRow(line, "b");
  assert.ok(row.length > 12 && row.length < 30);
  assert.ok(row.every(([x, z]) => Math.abs(z) < 1 || Math.abs(x - 100) < 1));
  const gaps = row.slice(1).map(([x, z], i) => Math.hypot(x - row[i][0], z - row[i][1]));
  assert.ok(Math.max(...gaps) - Math.min(...gaps) > 3);
  assert.deepEqual(plantRow(line, "b"), row);
});

test("a hedge's bushes follow its line, close enough to touch, past its corners too", () => {
  const bushes = hedgerow([[0, 0], [10, 0], [10, 10]], 1.1);
  assert.ok(bushes.length > 20 && bushes.length < 34, `${bushes.length}`);
  assert.ok(bushes.every(([x, z, h]) => Math.min(Math.abs(z), Math.abs(x - 10)) < 0.2 && h > 1 && h < 1.5));
  for (let i = 1; i < bushes.length; i++) assert.ok(Math.hypot(bushes[i][0] - bushes[i - 1][0], bushes[i][1] - bushes[i - 1][1]) < 1.3);
});
