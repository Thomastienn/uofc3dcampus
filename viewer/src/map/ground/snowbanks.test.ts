import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../schema/floorplan";
import { bankMesh, offset, runs, snowBanks, wander } from "./snowbanks.ts";
import { hash } from "./instancing/variants.ts";

// world metres back to [lat, lon] (osmGround.ts project's inverse), to write fixtures in metres
const RAD = Math.PI / 180, R = 6371008.8;
const ll = ([x, z]: Point) => [51.078 - z / (RAD * R), -114.13 + x / (RAD * R * Math.cos(51.078 * RAD))];
const road = (pts: Point[], highway = "residential") => ({ kind: "road" as const, highway, line: pts.map(ll) });

test("offset moves a line to its left (x east, z south), mitred at corners", () => {
  assert.deepEqual(offset([[0, 0], [10, 0]], 2).map((p) => p.map(Math.round)), [[0, -2], [10, -2]]);
  const [, c] = offset([[0, 0], [10, 0], [10, 10]], 1);
  assert.ok(Math.abs(c[0] - 11) < 0.01 && Math.abs(c[1] + 1) < 0.01, `${c}`);
  const sq = offset([[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], 1);
  assert.deepEqual(sq[0].map(Math.round), [-1, -1]);
  assert.deepEqual(sq[4], sq[0]);
});

test("runs cut gaps and keep only corners and run ends", () => {
  const out = runs([[0, 0], [20, 0], [20, 20]], ([x, z]) => !(x > 8 && x < 12) && z < 15);
  assert.equal(out.length, 2);
  assert.deepEqual(out[0][0], [0, 0]);
  assert.ok(out[0].length === 2 && out[0][1][0] <= 8);
  assert.deepEqual(out[1].map((p) => p.map(Math.round)), [[12, 0], [20, 0], [20, 14]]);
});

test("a road gets a bank down each kerb, cut where a path crosses", () => {
  const b = snowBanks({ areas: [], lines: [road([[-50, 0], [50, 0]]), { kind: "path", highway: "footway", line: [[0, -20], [0, 20]].map((p) => ll(p as Point)) }] });
  // two kerbs x two sides of the crossing
  assert.equal(b.ridges.length, 4);
  for (const r of b.ridges) {
    assert.equal(r[0], 0.5);
    for (let i = 1; i < r.length; i += 2) {
      assert.ok(Math.abs(Math.abs(r[i + 1]) - 4) < 0.15, `kerb line at ${r[i + 1]}`); // residential 7 m: 3.5 + 0.5
      assert.ok(Math.abs(r[i]) > 2, "clear of the crosswalk");
    }
    assert.equal(Math.sign(r[3] - r[1]), -Math.sign(r[2]), "the road on its right (x east, z south)");
  }
});

test("a parking lot gets banks outside its edges, a pile at each corner, and none on the road into it", () => {
  const lot: Point[] = [[0, 0], [40, 0], [40, 30], [0, 30], [0, 0]];
  for (const ring of [lot, [...lot].reverse()]) {
    const b = snowBanks({ areas: [{ kind: "parking", rings: [ring.map(ll)] }], lines: [road([[20, 15], [20, 80]], "service")] });
    assert.equal(b.piles.length / 3, 4);
    for (let i = 0; i < b.piles.length; i += 3) assert.ok(b.piles[i] < 0 || b.piles[i] > 40 || b.piles[i + 1] < 0 || b.piles[i + 1] > 30, "pile outside");
    const lotRidges = b.ridges.filter((r) => r[0] === 0.65);
    assert.ok(lotRidges.length >= 2);
    for (const r of lotRidges)
      for (let i = 1; i < r.length; i += 2) {
        const [x, z] = [r[i], r[i + 1]];
        assert.ok(x < -1 || x > 41 || z < -1 || z > 31, `outside the lot: ${x}, ${z}`);
        assert.ok(!(z > 30 && Math.abs(x - 20) < 4), "gap at the entrance");
      }
    // the service road's banks stop at the lot
    for (const r of b.ridges.filter((r) => r[0] !== 0.65)) for (let i = 2; i < r.length; i += 2) assert.ok(r[i] > 29, `${r[i]}`);
  }
});

test("the bank mesh: ridges flat at their ends, every triangle facing up at full snow, nothing up with no snow", () => {
  const { pos, lift, index } = bankMesh({ ridges: [[0.6, 0, 0, 20, 0, 20, 15]], piles: [40, 40, 3] }, () => 0);
  assert.equal(pos.length, lift.length * 3);
  for (const i of [0, 1, 2, 3, 4]) assert.equal(lift[i], 0, "ridge start flat");
  const ridge = Math.max(...lift.slice(0, -17)); // a pile is its centre and two rings of 8
  assert.ok(ridge > 0.3 && ridge < 0.8, `${ridge}`);
  assert.ok(lift.at(-17)! > 1, "pile peak");
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index[t + k]);
    const p = (v: number) => [pos[v * 3], pos[v * 3 + 1] + lift[v], pos[v * 3 + 2]];
    const [pa, pb, pc] = [p(a), p(b), p(c)];
    const u = [pb[0] - pa[0], pb[2] - pa[2]], v = [pc[0] - pa[0], pc[2] - pa[2]];
    assert.ok(u[1] * v[0] - u[0] * v[1] >= 0, `triangle ${t / 3} faces down`); // y of (b-a) x (c-a)
  }
});

test("wander: the hash at each knot, smooth and in 0..1 between", () => {
  for (const t of [0, 1, 2, 7]) assert.ok(Math.abs(wander(3, 4, t) - hash(3, 4, t)) < 1e-12);
  for (let t = 0; t < 5; t += 0.01) {
    const v = wander(3, 4, t);
    assert.ok(v >= 0 && v < 1);
    assert.ok(Math.abs(wander(3, 4, t + 0.001) - v) < 0.01, `jump at ${t}`);
  }
});

test("the bank mesh strays and widens away from the road, never onto it", () => {
  // along x: the road on the right is +z, away is -z
  const { pos } = bankMesh({ ridges: [[0.6, 0, 0, 200, 0]], piles: [] }, () => 0);
  const zs = pos.filter((_, i) => i % 3 === 2);
  assert.ok(Math.max(...zs) <= 0.35 + 1.15 * 0.6 * 1.15 + 1e-9, `onto the road: ${Math.max(...zs)}`);
  assert.ok(Math.min(...zs) < -(0.35 + 1.15 * 0.6 * 1.15), `${Math.min(...zs)}`);
});
