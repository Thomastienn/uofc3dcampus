import assert from "node:assert/strict";
import { test } from "node:test";
import type { Floor, NavGraph, Prop } from "../../../../schema/floorplan";
import { roomLooks, type Look } from "./looks.ts";
import { roomUseProps } from "./roomUse.ts";

const x = { origin: [0, 0], mpp: 1 } as never;
const floor = { id: "X/F01", spaces: [
  { id: "s", kind: "room", label: "101a", polygon: [[0, 0], [9, 0], [9, 12], [0, 12]] },
  { id: "t", kind: "room", label: "102", polygon: [[20, 0], [29, 0], [29, 12], [20, 12]] }] } as unknown as Floor;
const graph = { nodes: [{ id: "s", floorId: "X/F01", point: [4.5, 6], kind: "space" }, { id: "d", floorId: "X/F01", point: [4.5, 0], kind: "door", rot: 0 }],
  edges: [{ from: "s", to: "d", kind: "walk", meters: 1, accessible: true }] } as unknown as NavGraph;
const item = (model: string, px: number): Prop => ({ kind: "item", model, x: px, z: 6, rot: 0 });

test("the furniture of a photographed room takes its colours, and no other room's does", () => {
  const props = [item("rm_chair", 3), item("rm_table2", 5), item("rm_board", 6), item("rm_podium", 7), item("rm_chair", 25)];
  const { rooms, props: out } = roomLooks(floor, x, graph, { "101A": { chair: "#c03020", table: "#e9e9e6", boards: "black", doors: ["back"] } }, props);
  assert.deepEqual(Object.keys(rooms), ["101A"]);
  assert.deepEqual(rooms["101A"].faces, [0, 1]);
  assert.deepEqual(out.map((p) => p.kind === "item" && [p.model, p.c]), [["rm_chair", "#c03020"], ["rm_table2", "#e9e9e6"], ["rm_blackboard", undefined], ["rm_podium", undefined], ["rm_chair", undefined]]);
});

test("a room with rows of seats on its plan faces down them", () => {
  const seats: Prop = { kind: "seating", x: 4, z: 6, rot: Math.PI / 2, w: 4, d: 0.9 }; // the rows rise along +x
  const { rooms, props } = roomLooks(floor, x, graph, { "101A": { chair: "#334455" } }, [seats]);
  assert.deepEqual(rooms["101A"].faces.map((v) => v + 0), [-1, 0]);
  assert.equal((props[0] as { c?: string }).c, "#334455");
});

test("tables stand in the groups photos show", () => {
  const furnish = (look?: Look) => roomUseProps(floor, x, graph, (l) => (l === "101a" ? { use: "CLAS", cap: 24, look } : undefined), []).props.flatMap((p) => (p.kind === "item" ? Array(p.n ?? 1).fill(p) : []));
  const pods = furnish({ layout: "pods" }), turns = (all: Prop[]) => new Set(all.flatMap((p) => (p.kind === "item" && p.model === "rm_chair" ? [Math.round(p.rot * 100)] : []))).size;
  assert.ok(pods.filter((p) => p.model === "rm_table2").length >= 4);
  assert.equal(turns(pods), 4, "chairs on all four sides");
  assert.equal(turns(furnish()), 1, "rows all look ahead");
  assert.equal(furnish({ boards: "none" }).filter((p) => p.model === "rm_board").length, 0);
});
