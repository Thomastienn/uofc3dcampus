import assert from "node:assert/strict";
import { test } from "node:test";
import { stairPieces, stairWalk, type Piece } from "./stair.ts";

const tops = (ps: Piece[]) => ps.filter((p) => p.part === "step").map((p) => p.y + p.h / 2);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

test("switchback: plan tread count per flight, even risers up to the next floor", () => {
  const ps = stairPieces(2.9, 5.5, 4, 11); // 12 risers per flight, 24 in all
  const t = tops(ps), h = 4 / 24;
  assert.equal(t.length, 22);
  assert.equal(ps.filter((p) => p.part === "nosing").length, 22);
  t.slice(0, 11).forEach((y, i) => assert.ok(near(y, (i + 1) * h), `flight 1 step ${i}: ${y}`));
  t.slice(11).forEach((y, i) => assert.ok(near(y, 2 + (i + 1) * h), `flight 2 step ${i}: ${y}`));
  const landings = ps.filter((p) => p.part === "landing").map((p) => p.y + p.h / 2);
  assert.deepEqual(landings.map((y) => +y.toFixed(4)), [2, 4]);
  // flights rise in opposite directions, inside the box
  const z = ps.filter((p) => p.part === "step").map((p) => p.z);
  assert.ok(z[10] > z[0] && z[21] < z[11]);
  for (const p of ps) assert.ok(Math.abs(p.z) + p.d / 2 <= 2.75 + 1e-9 && Math.abs(p.x) + p.w / 2 <= 1.45 + 1e-9);
});

test("straight flight without a count: risers at most 0.18 m, top landing at the next floor", () => {
  const ps = stairPieces(1.5, 8, 4);
  const t = tops(ps);
  assert.equal(t.length, 22); // ceil(4 / 0.18) = 23 risers, the last onto the landing
  assert.ok(t.every((y, i) => near(y, (i + 1) * (4 / 23))));
  const top = ps.find((p) => p.part === "landing")!;
  assert.ok(near(top.y + top.h / 2, 4));
  assert.equal(ps.filter((p) => p.part === "rail").length, 6); // two rails, two posts each
});

test("a short plan tread count never gives a riser over 0.18 m", () => {
  for (const w of [1.5, 2.9]) {
    const t = tops(stairPieces(w, 6, 4, 7));
    assert.ok(t[0] <= 0.18 + 1e-9, `w ${w}: riser ${t[0]}`);
  }
});

test("flights from the plan override the width guess", () => {
  const landings = (ps: Piece[]) => ps.filter((p) => p.part === "landing").length;
  assert.equal(landings(stairPieces(1.8, 6, 4, 10, 2)), 2); // narrow, but the plan shows two flights
  assert.equal(tops(stairPieces(3, 6, 4, 10, 1)).length, 22); // in the switchback width range, but one flight: 23 risers
});

test("walk line climbs each flight over its own steps, floor to floor", () => {
  for (const [w, d, treads] of [[2.9, 5.5, 11], [8, 8.4, undefined]] as const) {
    const steps = stairPieces(w, d, 4, treads).filter((p) => p.part === "step"), pts = stairWalk(w, d, 4, treads);
    assert.equal(pts[0][1], 0);
    assert.equal(pts.at(-1)![1], 1);
    // each rising leg: along the x of the steps under it, from the first step's foot to the last's top
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      if (a[1] === b[1]) continue;
      const under = steps.filter((s) => near(s.x, a[0]) && s.y + s.h / 2 > a[1] * 4 && s.y + s.h / 2 <= b[1] * 4 + 1e-9);
      assert.ok(under.length > 3, `leg ${i} over steps`);
      const zs = under.map((s) => s.z);
      assert.ok(near(Math.abs(a[2] - b[2]), Math.max(...zs) - Math.min(...zs) + under[0].d), `leg ${i} spans its flight`);
      assert.ok(Math.sign(b[2] - a[2]) === Math.sign(zs.at(-1)! - zs[0]), `leg ${i} climbs the way the steps rise`);
    }
  }
});
