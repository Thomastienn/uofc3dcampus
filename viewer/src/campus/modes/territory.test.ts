import { test } from "node:test";
import assert from "node:assert/strict";
import { edge, fill, fillRing, grid, spread } from "./territory.ts";

const rows = ({ w, cells }: ReturnType<typeof grid>) => Array.from({ length: cells.length / w }, (_, y) => [...cells.slice(y * w, (y + 1) * w)].join(""));

test("a triangle marks the cells under it, whichever way it winds, and stays on the grid", () => {
  const a = grid(4, 4), b = grid(4, 4);
  fill(a, 1, 0, 0, 4, 0, 0, 4);
  fill(b, 1, 0, 0, 0, 4, 4, 0);
  assert.deepEqual(rows(a), ["1111", "1110", "1100", "1000"]);
  assert.deepEqual(rows(b), rows(a));
  fill(a, 2, 2, 0, 2, 4, 2, 2); // a wall from above: nothing
  fill(a, 3, -50, -50, -40, -50, -50, -40); // off the grid: nothing
  assert.deepEqual(rows(a), rows(b));
});

test("an outline marks the cells inside it, its notch left out, and stays on the grid", () => {
  const g = grid(4, 4);
  fillRing(g, 1, [[0, 0], [9, 0], [9, 4], [3, 4], [3, 2], [1, 2], [1, 4], [0, 4]]);
  assert.deepEqual(rows(g), ["1111", "1111", "1001", "1001"]);
  fillRing(g, 2, [[-9, -9], [-5, -9], [-5, -5]]); // off the grid: nothing
  assert.deepEqual(rows(g), ["1111", "1111", "1001", "1001"]);
});

test("zones reach out to the limit, meet halfway, and do not wrap round the grid's sides", () => {
  const g = grid(9, 3);
  g.cells[9] = 1; // left and right ends of the middle row
  g.cells[17] = 2;
  spread(g, 3);
  assert.equal(rows(g)[1], "111102222"); // 3 cells out from each end, the middle free
  const h = grid(6, 2);
  h.cells[0] = 1;
  spread(h, 1);
  assert.deepEqual(rows(h), ["110000", "100000"]);
});

test("an edge is where the next cell is free or another building's", () => {
  const g = grid(5, 5);
  fill(g, 1, 0, 0, 10, 0, 0, 10); // all of it
  assert.equal(edge(g, 12), false);
  g.cells[13] = 2;
  assert.equal(edge(g, 12), true);
});
