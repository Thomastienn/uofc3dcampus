import assert from "node:assert/strict";
import { test } from "node:test";
import { stairPieces, stairWalk, type Piece, type Stair } from "./stair.ts";

const tops = (ps: Piece[]) => ps.filter((p) => p.part === "step").map((p) => p.y + p.h / 2);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
// up along +z at x = -1, back along -z at x = 1
const back: Stair = {
  runs: [{ x: -1, z: 0, rot: 0, w: 1.2, d: 3, n: 12 }, { x: 1, z: 0, rot: Math.PI, w: 1.2, d: 3, n: 12 }],
  pads: [{ x: 0, z: 2.2, rot: 0, w: 3.2, d: 1.4, after: 0 }],
};
// up along +x, then on along +z
const turn: Stair = { runs: [{ x: 0, z: 0, rot: Math.PI / 2, w: 1.2, d: 2.8, n: 11 }, { x: 2, z: 2, rot: 0, w: 1.2, d: 1.4, n: 6 }] };

test("the plan's treads, even risers over all flights, landing between them", () => {
  const ps = stairPieces(back, 4), t = tops(ps);
  assert.equal(t.length, 22); // 12 risers a flight, the last onto the landing or the upper floor
  t.slice(0, 11).forEach((y, i) => assert.ok(near(y, ((i + 1) * 4) / 24), `flight 1 step ${i}: ${y}`));
  t.slice(11).forEach((y, i) => assert.ok(near(y, 2 + ((i + 1) * 4) / 24), `flight 2 step ${i}: ${y}`));
  const [pad] = ps.filter((p) => p.part === "landing");
  assert.ok(near(pad.y + pad.h / 2, 2));
});

test("steps lie on their flight's box and climb the way it says", () => {
  const steps = stairPieces(back, 4).filter((p) => p.part === "step");
  assert.ok(steps.slice(0, 11).every((p, i, a) => near(p.x, -1) && (!i || p.z > a[i - 1].z)));
  assert.ok(steps.slice(11).every((p, i, a) => near(p.x, 1) && (!i || p.z < a[i - 1].z)));
  assert.ok(steps.every((p) => Math.abs(p.z) + p.d / 2 <= 1.5 + 1e-9));
});

test("fewer treads drawn than the storey needs: no riser over 0.18 m", () => {
  const t = tops(stairPieces({ runs: [{ x: 0, z: 0, rot: 0, w: 1.5, d: 4, n: 7 }] }, 4));
  assert.equal(t.length, 22); // ceil(4 / 0.18) = 23 risers
  assert.ok(t.every((y, i) => near(y, ((i + 1) * 4) / 23)));
});

test("walk line climbs each flight over its own steps, floor to floor", () => {
  for (const s of [back, turn]) {
    const pts = stairWalk(s, 4);
    assert.equal(pts[0][1], 0);
    assert.ok(near(pts.at(-1)![1], 1));
    assert.ok(pts.every((p, i) => !i || p[1] >= pts[i - 1][1] - 1e-9));
    for (const r of s.runs!) {
      const at = (k: number) => pts.findIndex((p) => near(p[0], r.x + (k * r.d * Math.sin(r.rot)) / 2) && near(p[2], r.z + (k * r.d * Math.cos(r.rot)) / 2));
      assert.ok(at(-1) >= 0 && at(1) === at(-1) + 1, "foot, then head");
    }
  }
});

test("rows of seats beside a flight climb from its foot to its head in their own steps, without rails", () => {
  const s: Stair = { runs: [{ x: 0, z: 0, rot: 0, w: 2, d: 3, n: 12 }], tiers: [{ x: 3, z: 0, rot: 0, w: 4, d: 2, n: 4, beside: 0 }] };
  const rows = stairPieces(s, 4).filter((p) => p.x > 1.5);
  assert.deepEqual(rows.filter((p) => p.part === "step").map((p) => p.y + p.h / 2), [1, 2, 3]);
  assert.ok(rows.every((p) => p.part !== "rail"));
});
