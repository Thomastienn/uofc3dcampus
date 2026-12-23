import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BALLAST, PAVING, RAIL_H, SLAB, TIE, type Railway } from "./line.ts";
import { beds, PROUD, rails, ties } from "./mesh.ts";

/** A straight track along x at y 1, 40 m long, on flat ground at 0.8. */
const track = (bed: number): Railway => ({ tracks: [{ p: Array.from({ length: 21 }, (_, i) => [2 * i, 0, 1]).flat(), bed: Array(21).fill(bed), main: true }], poles: [], barriers: [] });
const ground = () => 0.8;
const col = (pos: number[], c: number) => pos.filter((_, i) => i % 3 === c);
/** The z of every upward normal's sign: faces wound to be seen from above. */
const up = (pos: number[]) => Array.from({ length: pos.length / 9 }, (_, t) => { const [ax, , az, bx, , bz, cx, , cz] = pos.slice(9 * t, 9 * t + 9); return (bz - az) * (cx - ax) - (bx - ax) * (cz - az); });

const near = (a: number, b: number, by = 0.005) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

describe("the track's shapes", () => {
  it("puts the rails' heads at the gauge, on the rail height", () => {
    const { pos } = rails(track(BALLAST)), top = pos.flatMap((v, i) => (i % 3 === 1 && v === 1 ? [Math.abs(pos[i + 1])] : []));
    near(Math.min(...top) * 2, 1.435);
    near(Math.min(...col(pos, 1)), 1 - RAIL_H);
  });
  it("raises the ballast to just under the ties, with shoulders down into the ground", () => {
    const { pos } = beds(track(BALLAST), ground);
    near(Math.max(...col(pos, 1)), 1 - RAIL_H - PROUD);
    assert.ok(Math.min(...col(pos, 1)) < 0.5); // the ground is drawn at 0.5 (terrain.ts LAND)
    assert.ok(Math.max(...col(pos, 2)) > 1.9);
    assert.equal(up(pos).every((n) => n >= 0), true);
  });
  it("paves flush with the rails", () => near(Math.max(...col(beds(track(PAVING), ground).pos, 1)), 0.988));
  it("lays ties at their spacing, only in ballast", () => {
    const t = ties(track(BALLAST));
    near(t[4] - t[0], TIE);
    assert.equal(t.length / 4, Math.floor(40 / TIE));
    assert.deepEqual([ties(track(SLAB)), ties(track(PAVING))], [[], []]);
  });
});
