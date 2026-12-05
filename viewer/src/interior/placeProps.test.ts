import assert from "node:assert/strict";
import { test } from "node:test";
import type { Floor } from "../../../schema/floorplan";
import type { Place } from "../map/places/places.ts";
import { nearestWall, placeProps } from "./placeProps.ts";

const x = { origin: [0, 0], mpp: 1, rotation: 0 } as never;
const square = (w: number, d: number): [number, number][] => [[0, 0], [w, 0], [w, d], [0, d]];
const floor = (poly: [number, number][], kind = "room") => ({ id: "X/F01", spaces: [{ id: "s", kind, polygon: poly, centroid: [0, 0] }] }) as unknown as Floor;
const place = (name: string, kind: Place["kind"], at: [number, number]): Place =>
  ({ id: name, name, kind, b: "X", floorId: "X/F01", room: null, x: at[0], z: at[1], precision: "point" });

test("places other than the bookstore get nothing generated: their props are authored (authored.ts)", () => {
  const ps = [place("Carl's Jr.", "food", [3, 3]), place("TD ATM", "atm", [1, 1]), place("Gold Gym", "gym", [5, 5]), place("Study area (ST 138)", "service", [3, 3])];
  assert.deepEqual(placeProps(floor(square(6, 6)), x, null, ps), []);
});

test("the bookstore with no known spot gets nothing", () => {
  const p = place("UCalgary Bookstore", "shop", [3, 3]);
  assert.deepEqual(placeProps(floor(square(6, 6)), x, null, [{ ...p, precision: "building" }, { ...p, floorId: null }]), []);
});

test("nearestWall faces into the polygon", () => {
  const w = nearestWall([5, 1], [square(10, 10)])!;
  assert.deepEqual([w.q, w.nz], [[5, 0], 1]);
});

test("the bookstore's free-standing fixtures keep off the walking lines; its gates and header stay", () => {
  const p = place("UCalgary Bookstore", "shop", [0, 0]), f = floor([[-200, -200], [200, -200], [200, 200], [-200, 200]], "shop");
  const free = placeProps(f, x, null, [p]).filter((q) => q.kind === "item" && q.model !== "bk_gate" && q.model !== "fascia");
  assert.ok(free.length);
  const [a] = free as { x: number; z: number }[];
  const graph = { nodes: [{ id: "m", floorId: "X/F01", point: [a.x - 5, a.z], kind: "corridor" }, { id: "n", floorId: "X/F01", point: [a.x + 5, a.z], kind: "corridor" }],
    edges: [{ from: "m", to: "n" }] } as never;
  const out = placeProps(f, x, graph, [p]);
  assert.ok(!out.some((q) => q.kind === "item" && q.x === a.x && q.z === a.z));
  assert.ok(out.some((q) => q.kind === "item" && q.model === "bk_gate"));
});
