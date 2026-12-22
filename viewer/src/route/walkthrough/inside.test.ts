import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavNode } from "../../../../schema/floorplan";
import "../../dev/nodeImports.ts";

const { passed } = await import("./inside.ts");

test("only what the plan draws no doorway for is cut open, square to the route", () => {
  const node = (kind: NavNode["kind"], x: number, z: number, o?: Partial<NavNode>): NavNode => ({ id: "", kind, floorId: "A/1", point: [x, z], ...o });
  const cuts = passed([node("space", 0, 0), node("door", 2, 0), node("corridor", 4, 0), node("door", 4, 2, { rot: 0 }), node("exit", 4, 5), node("outdoor", 4, 9, { floorId: "" })]);
  assert.deepEqual(cuts.map(({ floor, x, z, rot }) => [floor, x, z, rot]), [["A/1", 2, 0, Math.PI / 2], ["A/1", 4, 5, 0]]);
});
