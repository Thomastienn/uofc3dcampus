import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../schema/floorplan";
import { flights } from "./flights.ts";
import type { Seg } from "./shapes.ts";
import { climbs, stairProp, type Well } from "./stairs.ts";

// a stairwell 3 m wide (x) and 6 m long (z), its door at the z = 0 end
const POLY: Point[] = [[0, 0], [3, 0], [3, 6], [0, 6]];
/** Tread lines 0.28 m apart from z0, in the left or right half. */
const treads = (side: 0 | 1, n: number, z0 = 1.5): Seg[] => Array.from({ length: n }, (_, i) => [[0.1 + 1.5 * side, z0 + 0.28 * i], [1.4 + 1.5 * side, z0 + 0.28 * i]]);
/** The same flight with a break line across it: four treads cut short by it. */
const cut = (side: 0 | 1): Seg[] => [...treads(side, 11).map((s, i): Seg => (i > 3 && i < 8 ? [s[0], [s[0][0] + 0.5, s[0][1]]] : s)), [[0.1 + 1.5 * side, 3.6], [1.4 + 1.5 * side, 2.7]]];
const well = (id: string, segs: Seg[], up?: string, extra: Partial<Well> = {}): Well => {
  const all = flights(segs, 2);
  return { id, poly: POLY, doors: [[1.5, 0]], flights: all.filter((f) => f.n > 2), small: all.filter((f) => f.n === 2), up, ...extra };
};
const side = (c: { x: number }) => (c.x < 1.5 ? 0 : 1);

test("a flight cut by its break line is one flight, and known as cut", () => {
  const [a, b, ...more] = flights([...cut(0), ...treads(1, 11)]).sort((p, q) => p.x - q.x);
  assert.equal(more.length, 0);
  assert.deepEqual([a.n, b.n, b.ragged], [11, 11, 0]);
  assert.ok(a.ragged >= 2);
});

test("up from the door along the flight the plan cuts, back along the other", () => {
  for (const s of [0, 1] as const) {
    const other = (1 - s) as 0 | 1;
    const { run, guess } = climbs([well("1", [...cut(s), ...treads(other, 11)], "2"), well("2", [...treads(0, 11), ...treads(1, 11)])]).get("1")!;
    assert.equal(guess, false);
    assert.deepEqual(run.map(side), [s, other]);
    assert.ok(run[0].uz > 0.99 && run[1].uz < -0.99, "away from the door, then back to it");
  }
});

test("the lowest floor draws only the first flight; every floor above climbs the same way", () => {
  const both = [...treads(0, 11), ...treads(1, 11)];
  const all = climbs([well("1", treads(1, 5), "2"), well("2", both, "3"), well("3", [], "4"), well("4", both)]);
  assert.deepEqual(["1", "2", "3"].map((id) => all.get(id)!.run.map(side)), [[1, 0], [1, 0], [1, 0]]);
  assert.equal(all.get("1")!.run[0].n, 11); // as long as the floor above draws it
  assert.ok(!all.has("4"), "nothing climbs from the top");
});

test("the lowest floor climbs the one flight it draws, though the floors above start on the other", () => {
  const up = [...cut(0), ...treads(1, 11)];
  const all = climbs([well("1", treads(1, 5), "2", { doors: [] }), well("2", up, "3", { doors: [] }), well("3", up, "4", { doors: [] }), well("4", up, undefined, { doors: [] })]);
  assert.deepEqual(["1", "2", "3"].map((id) => side(all.get(id)!.run[0])), [1, 0, 0]);
});

test("no treads on any floor: a marked guess, two flights along the longer side, up from the door", () => {
  const { run, guess } = climbs([well("1", [], "2"), well("2", [])]).get("1")!;
  assert.ok(guess);
  assert.equal(run.length, 2);
  assert.ok(run[0].uz > 0.99 && run[1].uz < -0.99);
  const far = climbs([well("1", [], "2", { doors: [[1.5, 6]] }), well("2", [], undefined, { doors: [[1.5, 6]] })]).get("1")!.run;
  assert.ok(far[0].uz < -0.99, "the door at the other end turns it round");
});

test("doors at opposite ends: a third flight over the first, and the next floor starts on the other one", () => {
  const short = [...treads(0, 8), ...treads(1, 8)], near: Point[] = [[1.5, 0]], far: Point[] = [[1.5, 6]];
  const all = climbs([well("1", short, "2", { doors: near }), well("2", short, "3", { doors: far }), well("3", short, undefined, { doors: near })]);
  const [a, b] = ["1", "2"].map((id) => all.get(id)!.run);
  assert.deepEqual([a, b].map((r) => r.map((c) => Math.sign(Math.round(c.uz)))), [[1, -1, 1], [-1, 1, -1]]);
  assert.ok(side(a[0]) === side(a[2]) && side(a[0]) !== side(a[1]));
  const same = climbs([well("1", short, "2"), well("2", short)]).get("1")!.run;
  assert.equal(same.length, 2, "doors at the same end: two");
  const guessed = climbs([well("1", [], "2", { doors: near }), well("2", [], undefined, { doors: far })]).get("1")!;
  assert.ok(guessed.guess && guessed.run.length === 3);
});

test("under 12 tread lines there is no headroom to go round again", () => {
  const low = [...treads(0, 6), ...treads(1, 5)];
  const { run, guess } = climbs([well("1", low, "2"), well("2", low, undefined, { doors: [[1.5, 6]] })]).get("1")!;
  assert.deepEqual([run.length, guess], [2, false]);
});

test("where storeys go round again, each starts on the flight its own plan marks, one copied from another floor too", () => {
  const near: Point[] = [[1.5, 0]], far: Point[] = [[1.5, 6]];
  const marks = (s: 0 | 1) => [...treads(s, 8).map((t, i): Seg => (i > 1 && i < 5 ? [t[0], [t[0][0] + 0.5, t[0][1]]] : t)), ...treads((1 - s) as 0 | 1, 8)];
  const first = (top: Seg[]) => {
    const all = climbs([well("1", marks(0), "2", { doors: near }), well("2", marks(1), "3", { doors: far }), well("3", marks(0), "4", { doors: near }), well("4", top, undefined, { doors: far })]);
    return ["1", "2", "3"].map((id) => [side(all.get(id)!.run[0]), all.get(id)!.run.length]);
  };
  assert.deepEqual(first(marks(1)), [[0, 3], [1, 3], [0, 3]]);
  assert.deepEqual(first(treads(1, 3)), [[0, 3], [1, 3], [0, 3]], "floor 4 draws too little: as floor 1, not the nearer floor 2");
});

test("a stair comes out where the floor above has it, though the door is nearer the other way", () => {
  const long: Point[] = [[0, 0], [1.5, 0], [1.5, 12], [0, 12]], end: Point[] = [[0, 8], [1.5, 8], [1.5, 12], [0, 12]];
  const up = (above: Point[]) => climbs([well("1", [], "2", { poly: long, doors: [[0.7, 12]] }), well("2", [], undefined, { poly: above, doors: [[0.7, 0]] })]).get("1")!.run;
  assert.ok(up(long)[0].uz < -0.99, "from door to door where it can come out anywhere");
  assert.ok(up(end)[0].uz > 0.99, "up to the end the floor above has it at");
});

test("a guessed stair starts on the door's side, or on the right with the door in the middle, alike on every floor", () => {
  const first = (x: number) => { const doors: Point[] = [[x, 6]], all = climbs([well("1", [], "2", { doors }), well("2", [], "3", { doors }), well("3", [], undefined, { doors })]); return ["1", "2"].map((id) => side(all.get(id)!.run[0])); };
  assert.deepEqual([first(0.5), first(2.5)], [[0, 0], [1, 1]]);
  assert.deepEqual(first(1.5), [1, 1]); // up from z = 6, north, the right hand is east
});

test("the flight back may start further back than the first one ends, on a landing that reaches it", () => {
  const long: Point[] = [[0, 0], [3, 0], [3, 10], [0, 10]], shift = (segs: Seg[]) => segs.map(([a, b]): Seg => [[a[0], a[1] + 2.5], [b[0], b[1] + 2.5]]);
  const w = well("1", shift([...cut(0), ...treads(1, 11)]), "2", { poly: long }), above = well("2", treads(1, 16, 0.3), undefined, { poly: [[0, -2], [3, -2], [3, 5], [0, 5]], doors: [[1.5, -2]] });
  const up = climbs([w, above]).get("1")!, ends = stairProp(w, up).pads!.filter((q) => q.after === 0).map((q) => q.z + q.d / 2);
  assert.deepEqual(up.run.map(side), [0, 1]);
  assert.ok(up.run[0].uz > 0.99 && up.run[1].uz < -0.99);
  assert.ok(Math.max(...ends) - Math.min(...ends) < 0.1, `the landing's sides end at ${ends}`);
});

test("two flights in one lane are climbed straight on, though the door is between them", () => {
  const lane: Point[] = [[0, 0], [1.7, 0], [1.7, 8], [0, 8]], both = [...treads(0, 8, 1), ...treads(0, 10, 4.2).map(([a, b]): Seg => [[a[0] + 0.2, a[1]], [b[0] + 0.2, b[1]]])];
  const { run } = climbs([well("1", both, "2", { poly: lane, doors: [[0.75, 3.5]] }), well("2", both, undefined, { poly: lane, doors: [[0.75, 8]] })]).get("1")!;
  assert.deepEqual(run.map((r) => Math.sign(r.uz)), [1, 1]);
});

test("the prop: box up the first flight, a landing past both flights to the wall", () => {
  const w = well("1", [...cut(0), ...treads(1, 11)], "2");
  const p = stairProp(w, climbs([w, well("2", [])]).get("1")!);
  assert.deepEqual([p.x, p.z, p.rot + 0, p.w, p.d, p.guess], [1.5, 3, 0, 3, 6, undefined]);
  const between = p.pads!.filter((q) => q.after === 0);
  assert.ok(between.length >= 2 && between.every((q) => q.z - q.d / 2 > 4.2 && q.z + q.d / 2 <= 6.05));
});

test("a wide flight split by a rail is one wide flight, not a way back down", () => {
  const long: Point[] = [[0, 0], [3, 0], [3, 8], [0, 8]];
  const both = [...treads(0, 18), ...treads(1, 18)];
  const { run } = climbs([well("1", both, "2", { poly: long }), well("2", both, undefined, { poly: long, doors: [[1.5, 8]] })]).get("1")!;
  assert.equal(run.length, 1);
  assert.ok(Math.abs(run[0].w - 2.8) < 0.01 && Math.abs(run[0].x - 1.5) < 0.01 && run[0].uz > 0.99);
});

test("two treads across the landing are a flight of their own between the two", () => {
  const apart = (side: 0 | 1): Seg[] => treads(side, 9).map(([a, b]) => side ? [[a[0] + 1, a[1]], [b[0] + 1, b[1]]] : [a, b]);
  const wide: Point[] = [[0, 0], [4, 0], [4, 6], [0, 6]];
  const all = [...apart(0), ...apart(1), [[1.85, 3.9], [1.85, 4.9]], [[2.15, 3.9], [2.15, 4.9]]] as Seg[];
  const { run } = climbs([well("1", all, "2", { poly: wide, doors: [[0.7, 0]] }), well("2", all, undefined, { poly: wide, doors: [[3.3, 0]] })]).get("1")!;
  assert.deepEqual(run.map((r) => r.n), [9, 2, 9]);
  assert.ok(run[1].ux > 0.99, "across, from the first flight to the last");
});
