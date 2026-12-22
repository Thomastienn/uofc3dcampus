import assert from "node:assert/strict";
import { test } from "node:test";
import { roadGraph, stopLines } from "./graph.ts";

// a crossroads at the origin: an east-west and a north-south way sharing the point (0, 0), both out to the map's edge
const cross = () => roadGraph([
  { hw: "tertiary", w: 12, pts: [-1100, 0, 0, 0, 1100, 0] },
  { hw: "tertiary", w: 12, pts: [0, -1100, 0, 0, 0, 1100] },
]);

test("ways split where they share a point; a car goes on any way but back", () => {
  const { edges, entries } = cross();
  assert.equal(edges.length, 8);
  for (const e of edges.filter((e) => e.p.pts.at(-1) === 0 && e.p.pts.at(-2) === 0)) {
    assert.equal(e.next.length, 3);
    assert.ok(!e.next.includes(e.rev));
  }
  assert.equal(entries.length, 4); // in from each arm's far end, where cars also leave (no next)
  assert.equal(edges.filter((e) => !e.next.length).length, 4);
});

test("oneway: one edge; a oneway into nothing in town is never turned onto; a dead end in town turns round", () => {
  const g = roadGraph([
    { hw: "tertiary", w: 12, pts: [-1100, 0, 0, 0] },
    { hw: "tertiary", w: 12, pts: [0, 0, 50, 0], oneway: 1 },
    { hw: "tertiary", w: 12, pts: [0, 0, 0, 80] },
  ]);
  assert.equal(g.edges.length, 6); // one of them the loop round the dead end
  const trap = g.edges.findIndex((e) => e.rev < 0);
  assert.ok(g.cut.has(trap));
  assert.ok(g.edges.every((e) => !e.next.includes(trap)));
  const stub = g.edges.find((e) => e.p.pts.at(-1) === 80)!;
  const [loop] = stub.next;
  assert.equal(g.edges[loop].hw, "loop");
  assert.deepEqual(g.edges[loop].next, [stub.rev]);
});

test("stop lines where an edge comes into a junction, on the clock of its heading; none leaving it", () => {
  const g = cross();
  stopLines(g, [[0, 0, 0, 12]]);
  for (const e of g.edges) {
    const into = e.p.pts.at(-1) === 0 && e.p.pts.at(-2) === 0;
    assert.equal(e.stops.length, into ? 1 : 0);
    if (!into) continue;
    assert.ok(Math.abs(e.stops[0].s - (e.p.len - 13)) < 1.01);
    assert.equal(e.stops[0].ns, e.p.pts[0] === 0); // the north-south way's edges start on x = 0
  }
});
