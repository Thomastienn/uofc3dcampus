import { test } from "node:test";
import assert from "node:assert/strict";
import { local, meet, turned, world, type Side } from "./classify.ts";

const box = (x0: number, z0: number, x1: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A building from x0 to x1 with a corridor to its walls between z -w and w, and rooms on both sides. */
function side(x0: number, x1: number, w: number, more: Partial<Side> = {}): Side {
  const ring = box(x0, -10, x1, 10);
  return { shell: 0, doors: [], walls: ring.flatMap((p, i) => [...p, ...ring[(i + 1) % 4]]), areas: [{ kind: "corridor", ring: box(x0, -w, x1, w) },
    { kind: "room", label: "1", ring: box(x0, w, x1, 10) }, { kind: "room", label: "2", ring: box(x0, -10, x1, -w) }], ...more };
}
const at = { x: -1, z: 0.5 }, to = { x: 1.4, z: 0.5 };
const near = (v: number, w: number) => assert.ok(Math.abs(v - w) < 0.11, `${v} is not ${w}`);

test("two corridors that meet are one open space, as wide as the narrower one, from plan to plan", () => {
  const w = meet(side(-20, 0, 2), side(0.4, 20, 3), at, to)!, [r] = w.stretches;
  assert.equal(w.kind, "open");
  assert.equal(w.slope, undefined);
  near(r.t[1] - r.t[0], 4), near(w.x + r.near, 0), near(w.x + r.far, 0.4), near(w.ux, 1);
  near(w.x, 0.2); // no step: the walked floor changes half way
});

test("a room in the way, or more than a wall between them: no way", () => {
  const shop = side(-20, 0, 2, { areas: [{ kind: "room", label: "9", ring: box(-1, -10, 0, 10) }, { kind: "corridor", ring: box(-20, -10, 0, 10) }] });
  assert.equal(meet(shop, side(0.4, 20, 2), at, to), null);
  assert.equal(meet(side(-20, 0, 2), side(4, 20, 2), at, to), null);
});

test("a doorway either plan draws there is as wide as drawn", () => {
  const w = meet(side(-20, 0, 3), side(0.4, 20, 3, { doors: [[0.4, 0, Math.PI / 2, 1], [0.4, 1, Math.PI / 2, 1], [9, 0, Math.PI / 2, 1]] }), at, to)!;
  assert.equal(w.kind, "doors");
  assert.equal(w.stretches.length, 1, "two leaves side by side are one doorway");
  const mid = local(w, 0.4, 0.5)[0];
  near(w.stretches[0].t[0], mid - 1), near(w.stretches[0].t[1], mid + 1);
});

test("a step is climbed on the lower floor, up to its edge, and ends before a door", () => {
  const w = meet(side(-20, 0, 2), side(0.4, 20, 2), at, to, 0.5)!;
  assert.deepEqual(w.slope, { on: "here", length: 2 });
  near(w.x, 0);
  assert.equal(meet(side(-20, 0, 2), side(0.4, 20, 2), at, to, -0.5)!.slope!.on, "there");
  near(meet(side(-20, 0, 2, { doors: [[-1.6, 0, Math.PI / 2, 1]] }), side(0.4, 20, 2), at, to, 0.5)!.slope!.length, 1.2);
});

test("what the plans do not tell comes from the hand-made list", () => {
  assert.equal(meet(side(-20, 0, 2), side(0.4, 20, 2), at, to, 0, { kind: "shut" })!.kind, "shut");
  const [t0, t1] = meet(side(-20, 0, 4), side(0.4, 20, 4), at, to, 0, { width: 2 })!.stretches[0].t;
  near(t1 - t0, 2);
});

test("a way seen from the other building is the same way", () => {
  const w = meet(side(-20, 0, 2), side(0.4, 20, 3), at, to, 0.5)!, back = turned(w);
  assert.deepEqual(turned(back), w);
  assert.equal(back.slope!.on, "there");
  const [x, z] = world(w, w.stretches[0].t[0], w.stretches[0].near), [t, s] = local(back, x, z);
  near(t, back.stretches[0].t[1]), near(s, back.stretches[0].far);
});

test("the start of the other's corridor on this plan ends in no wall; a jamb at the opening is kept", () => {
  const b = side(0.4, 30, 3), a = side(-20, 0, 2);
  const stub = (x: number) => ({ ...a, walls: [...Array.from(a.walls), ...[[0, -1.9, x, -1.9], [x, -1.9, x + 1, 1.9], [x + 1, 1.9, 0, 1.9]].flat()] }); // cut off at a slant
  const w = meet(stub(9), b, at, to)!;
  near(w.trim![0], 10), assert.equal(w.trim![1], 0);
  assert.deepEqual(turned(w).trim, [w.trim![1], w.trim![0]]);
  assert.equal(meet(stub(0.3), b, at, to)!.trim, undefined);
});

test("walls left standing across the way are found, up to a door or a room", () => {
  const b = side(0.4, 30, 3), a = side(-20, 0, 2), walled = (x: number, more: Partial<Side> = {}) => ({ ...a, walls: [...Array.from(a.walls), x, -2, x, 2], ...more });
  const w = meet(walled(-1), b, at, to)!;
  near(w.x - w.clear![0], -1.1), assert.equal(w.clear![1], 0);
  assert.deepEqual(turned(w).clear, [0, w.clear![0]]);
  assert.equal(meet(a, b, at, to)!.clear, undefined);
  assert.equal(meet({ ...a, walls: [...Array.from(a.walls), -1, -2, -1, -1.2] }, b, at, to)!.clear, undefined, "a stub at one side stays");
  assert.equal(meet(walled(-1, { doors: [[-1, 0, Math.PI / 2, 1]] }), b, at, to)!.clear, undefined, "a wall with a door in it stays");
  assert.equal(meet(walled(-4), b, at, to)!.clear, undefined, "so does one well inside");
});
