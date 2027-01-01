import assert from "node:assert/strict";
import { test } from "node:test";
import type { Floor, NavGraph, Point } from "../../../../schema/floorplan";
import { floorProps } from "./props.ts";
import { readWells, stairLines, stairWells } from "./wells.ts";

const line = (id: string, a: Point, b: Point) => ({ id, kind: "path", commands: [["M", ...a], ["L", ...b]] });
const lines = [0.2, 1.7].flatMap((x, f) => Array.from({ length: 11 }, (_, i) => line(`t${f}-${i}`, [x, 1.5 + 0.28 * i], [x + 1.2, 1.5 + 0.28 * i])));
const post = { id: "post", kind: "path", commands: [["M", 1.5, 1], ["L", 1.6, 1], ["L", 1.6, 1.1], ["L", 1.5, 1], ["Z"]] };
/** A floor with one stairwell, 3 x 6 m on the page; drawn: with its treads. */
const floor = (id: string, drawn: boolean) => ({
  id, primitives: drawn ? [...lines, post] : [],
  spaces: [{ id: `${id}/s`, kind: "stair", label: "1Y", shapeIds: [], polygon: [[0, 0], [3, 0], [3, 6], [0, 6]], centroid: [1.5, 3] }],
  features: drawn ? [{ id: "f", kind: "stair_lines", shapeIds: [...lines, post].map((l) => l.id) }] : [],
}) as unknown as Floor;
const node = (id: string, floorId: string, kind: string, point: Point) => ({ id, floorId, kind, point });
const graph = (ids: string[], up: [string, string][]) => ({
  nodes: ids.flatMap((f) => [node(`${f}/s`, f, "stair", [101.5, 3]), node(`${f}/d`, f, "door", [101.5, 0])]),
  edges: [...ids.map((f) => ({ from: `${f}/d`, to: `${f}/s`, kind: "walk", meters: 3, accessible: true })), ...up.map(([from, to]) => ({ from, to, kind: "stair", meters: 0, accessible: false }))],
}) as unknown as NavGraph;
const at = { mpp: 1, origin: [100, 0] as [number, number] };

test("stairLines: on the map, without newel posts", () => {
  const got = stairLines(floor("F1", true), at);
  assert.equal(got.length, 22);
  assert.deepEqual(got[0], { s: [[100.2, 1.5], [101.4, 1.5]], id: "t0-0" });
});

test("the stair stands on the lower floor, away from its door; the top floor has the treads flat", () => {
  const wells = stairWells([floor("F1", true), floor("F2", true)], { F1: at, F2: at }, graph(["F1", "F2"], [["F1/s", "F2/s"]]));
  const [stair] = wells.get("F1/s")!;
  assert.equal(stair.kind, "stair");
  assert.equal(stair.guess, undefined);
  assert.equal(stair.runs!.length, 2);
  assert.ok(Math.abs(stair.runs![0].rot) < 1e-6, "first flight away from the door at z = 0");
  assert.deepEqual(wells.get("F2/s")!.map((p) => [p.kind, p.treads]), [["steps", 11], ["steps", 11]]);
});

test("a flight climbed twice lies once on the top floor", () => {
  const short = (id: string) => { const f = floor(id, true); f.features[0].shapeIds = lines.filter((_, i) => i % 11 < 8).map((l) => l.id); return f; };
  const g = graph(["F1", "F2"], [["F1/s", "F2/s"]]);
  g.nodes.find((n) => n.id === "F2/d")!.point = [101.5, 6];
  const wells = stairWells([short("F1"), short("F2")], { F1: at, F2: at }, g);
  assert.equal(wells.get("F1/s")![0].runs!.length, 3);
  assert.equal(wells.get("F2/s")!.length, 2);
});

test("a stair is come to by its doors, guessed ones too, but not by the guessed door of a room beside it", () => {
  const g = graph(["F1"], []), beside = (id: string, z: number, kind: string, guess?: true) => {
    g.nodes.push({ ...node(`F1/${id}`, "F1", "door", [103, z]), guess } as never, node(`F1/${id}r`, "F1", kind, [105, z]) as never);
    for (const to of ["F1/s", `F1/${id}r`]) g.edges.push({ from: `F1/${id}`, to, kind: "walk", meters: 2, accessible: true } as never);
  };
  beside("a", 4, "space", true), beside("b", 5, "corridor", true), beside("c", 6, "space");
  assert.deepEqual(readWells([floor("F1", false)], { F1: at }, g).get("F1/s")!.doors, [[101.5, 0], [103, 5], [103, 6]]);
});

test("no treads drawn: a marked guess; joined to a stair with no outline, still a stair; joined to nothing, none", () => {
  const plain = [floor("F1", false), floor("F2", false)];
  assert.equal(stairWells(plain, { F1: at, F2: at }, graph(["F1", "F2"], [["F1/s", "F2/s"]])).get("F1/s")![0].guess, true);
  const byEye = stairWells([floor("F1", true)], { F1: at }, graph(["F1", "F2"], [["F1/s", "F2/s"]]));
  assert.deepEqual([...byEye.keys()], ["F1/s"]);
  assert.equal(stairWells(plain, { F1: at, F2: at }, graph(["F1", "F2"], [])).size, 0);
});

/** A straight stair of three flights and a row of seats beside each, drawn on the lower floor over its rooms: its space there, 3 x 6 m, is only
 * the first flight; the floor above has the 3 x 14 m it takes up. */
const long = (drawnAbove: boolean) => {
  const flight = (k: number) => [...Array.from({ length: 9 }, (_, i) => line(`w${k}-${i}`, [0, 0.5 + 4.5 * k + 0.28 * i], [1.5, 0.5 + 4.5 * k + 0.28 * i])),
    ...Array.from({ length: 3 }, (_, i) => line(`r${k}-${i}`, [1.5, 0.5 + 4.5 * k + 0.84 * i], [3, 0.5 + 4.5 * k + 0.84 * i]))];
  const all = [0, 1, 2].flatMap(flight), low = floor("F1", false), high = floor("F2", drawnAbove);
  Object.assign(low, { primitives: all, features: [{ id: "f", kind: "stair_lines", shapeIds: all.map((l) => l.id) }] });
  low.spaces[0].polygon = [[0, 0], [3, 0], [3, 3], [0, 3]];
  high.spaces[0].polygon = [[0, 0], [3, 0], [3, 14], [0, 14]];
  const g = graph(["F1", "F2"], [["F1/s", "F2/s"]]);
  g.nodes.find((n) => n.id === "F2/d")!.point = [101.5, 14];
  low.spaces.push({ ...low.spaces[0], id: "F1/r", kind: "room", label: "1", polygon: [[0, 3.1], [3, 3.1], [3, 14], [0, 14]] });
  const wells = stairWells([low, high], { F1: at, F2: at }, g);
  return Object.assign(wells, { below: floorProps(low, at, g, false, wells) });
};

test("a stair over other rooms is as long as the floor above has it, with the rows beside its flights", () => {
  const wells = long(false), [stair] = wells.get("F1/s")!;
  assert.equal(stair.d, 14);
  assert.deepEqual(stair.runs!.map((r) => [r.n, Math.round(r.z * 10) / 10]), [[9, 1.6], [9, 6.1], [9, 10.6]]);
  assert.deepEqual(stair.tiers!.map((t) => [t.beside, t.n, t.w]), [[0, 3, 1.5], [1, 3, 1.5], [2, 3, 1.5]]);
  assert.equal(wells.get("F2/s")!.length, 6, "flights and rows, flat, where it comes out");
  assert.deepEqual(wells.below.filter((p) => p.kind === "steps" || p.kind === "rail"), [], "no raised floor in the room under it");
});

test("where the floor above draws the flights itself, what the lower one has outside its space is not of the stair", () => {
  const [stair] = long(true).get("F1/s")!;
  assert.equal(stair.tiers, undefined);
  assert.equal(stair.d, 3);
});
