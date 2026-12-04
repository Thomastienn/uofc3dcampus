import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { Floor, ItemProp, NavGraph, Prop } from "../../../schema/floorplan";
import { inside, toWorld } from "../geometry.ts";
import type { Place, Places } from "../map/places/places.ts";
import { BOOK_SIZE, ENTRANCE, LAYOUT } from "./bookstoreProps.ts";
import { placeProps } from "./placeProps.ts";

const data = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), "utf8"));
const floor: Floor = data("MSC.json").floors.find((f: Floor) => f.id === "MSC/F01");
const x = data("layout.json").buildings.MSC.floors["MSC/F01"];
const graph: NavGraph = data("graph/MSC.json");
const place = (data("places.json") as Places).places.find((p: Place) => p.name === "UCalgary Bookstore")!;
const items = placeProps(floor, x, graph, [place]).filter((p: Prop): p is ItemProp => p.kind === "item");
const fixtures = items.filter((p) => p.model.startsWith("bk_"));
const doors = graph.nodes.filter((n) => n.floorId === floor.id && (n.kind === "door" || n.kind === "exit")).map((n) => n.point);
/** Corners of a fixture's footprint, shrunk by 5 cm. */
function corners(p: ItemProp) {
  const [w, d] = BOOK_SIZE[p.model], s = Math.sin(p.rot), c = Math.cos(p.rot);
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]): [number, number] => {
    const a = i * (w / 2 - 0.05), b = j * (d / 2 - 0.05);
    return [p.x + a * c + b * s, p.z - a * s + b * c];
  });
}

test("every bookstore fixture of the layout finds room on the real plan, and has a glb", () => {
  assert.equal(fixtures.length, LAYOUT.length + 2); // and the two entrance pedestals
  for (const m of Object.keys(BOOK_SIZE)) {
    assert.ok(existsSync(new URL(`../../../models/_interior/${m}.glb`, import.meta.url)), m);
    assert.ok(fixtures.some((p) => p.model === m), m);
  }
  assert.ok(!items.some((p) => p.model === "rack" || p.model === "bookshelf"));
});

test("fixtures stay in the room, off its columns, clear of doors and of each other", () => {
  const room = floor.spaces.filter((s) => s.label === "170").map((s) => s.polygon.map((p) => toWorld(x, p[0], p[1])))[0];
  // the plans' columns, in entrance coordinates (u right, v in)
  const columns = [-4.9, 4.1, 13.1, 21.3].flatMap((u) => [-2.8, 3.2, 12.2, 21.2, 29.5, 37.7].map((v) => [u, v]))
    .map(([u, v]): [number, number] => [ENTRANCE.x + u * ENTRANCE.uz - v * ENTRANCE.ux, ENTRANCE.z - u * ENTRANCE.ux - v * ENTRANCE.uz]);
  for (const p of fixtures.filter((p) => p.model !== "bk_gate")) { // pedestals stand in the doorway, outside the polygon
    const at = `${p.model} at ${p.x}, ${p.z}`;
    for (const q of corners(p)) assert.ok(inside(q, room), `${at} leaves the room`);
    for (const q of columns) assert.ok(!inside(q, corners(p)), `${at} stands in a column`);
    for (const q of doors) assert.ok(Math.hypot(p.x - q[0], p.z - q[1]) >= 1.8, `${at} blocks a door`);
  }
  fixtures.forEach((p, i) => {
    for (const o of fixtures.slice(i + 1)) {
      const a = corners(p), b = corners(o);
      // two rectangles are apart when some edge normal separates them
      const apart = [p.rot, o.rot].flatMap((r) => [r, r + Math.PI / 2]).some((r) => {
        const on = (c: [number, number][]) => c.map(([u, v]) => u * Math.cos(r) - v * Math.sin(r));
        return Math.max(...on(a)) < Math.min(...on(b)) || Math.max(...on(b)) < Math.min(...on(a));
      });
      assert.ok(apart, `${p.model} at ${p.x}, ${p.z} overlaps ${o.model} at ${o.x}, ${o.z}`);
    }
  });
});
