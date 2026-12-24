// Routes round closed construction areas (NavEdge.closed).
import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph } from "../../../schema/floorplan";
import { navigator } from "./nav.ts";
import { BEST } from "./prefs.ts";
import { reachFrom } from "./reach/search.ts";
import { trip } from "./tour.ts";

const node = (id: string, x = 0) => ({ id, floorId: "outdoor", point: [x, 0] as [number, number], kind: "outdoor" as const });
const edge = (from: string, to: string, meters: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", meters, accessible: true, ...more });
const at = (id: string) => ({ id, floorId: "outdoor", x: 0, z: 0 });
const nodes = ["A", "Z1", "Z2", "B", "R"].map((id, i) => node(id, i * 10));
const zone = { closed: "Lot 13 Closed" };
const ids = (nav: NavGraph, a: string, b: string) => { const r = navigator(nav)(at(a), at(b), BEST)!; return [r.nodes.map((n) => n.id).join(""), r.areas] as const; };

/** A to B straight through the area (30 m), or round it by R (300 m). */
const through = [edge("A", "Z1", 10, zone), edge("Z1", "Z2", 10, zone), edge("Z2", "B", 10, zone)], round = [edge("A", "R", 150), edge("R", "B", 150)];

test("a route goes round a closed area; with no other way it goes through and says so; with the area gone it is walked again", () => {
  assert.deepEqual(ids({ nodes, edges: [...through, ...round] }, "A", "B"), ["ARB", []]);
  assert.deepEqual(ids({ nodes, edges: through }, "A", "B"), ["AZ1Z2B", ["Lot 13 Closed"]]);
  assert.deepEqual(ids({ nodes, edges: [...through, ...round] }, "A", "Z2"), ["ARBZ2", ["Lot 13 Closed"]], "into it by the least of it");
  assert.deepEqual(ids({ nodes, edges: [...through.map(({ closed, ...e }) => e), ...round] }, "A", "B"), ["AZ1Z2B", []]);
});

test("the reach map goes into no closed area, but out of the one it starts in", () => {
  const find = navigator({ nodes, edges: [...through, ...round] }), barred = (id: string) => [...reachFrom(find.prices(at(id), BEST)!, () => false).barred];
  assert.deepEqual(barred("A"), [0, 1, 1, 0, 0]);
  assert.deepEqual(barred("Z1"), [0, 0, 0, 0, 0]);
});

test("a trip with stops names each closed area it crosses once", () => {
  const find = navigator({ nodes, edges: [...through, edge("B", "R", 150)] }), stops = ["A", "B", "Z1", "R"];
  assert.deepEqual(trip((i, j) => find(at(stops[i]), at(stops[j]), BEST), stops.length, true, false)!.areas, ["Lot 13 Closed"]);
});
