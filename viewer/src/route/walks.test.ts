import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavGraph, NavNode } from "../../../schema/floorplan";
import type { PoiRef } from "../ui/store.ts";
import { navigator } from "./nav.ts";
import "../dev/nodeImports.ts";

// Two buildings on a walkway. A has five doors: four by the walkway's near side that are nearest anything in a straight line but
// lead a long way round (a fence), and one behind, w, straight onto the walkway. B has two doors, B/e the near one.
//   A/w - p - q - B/e: 120 m; A/n1..4 - far - p - q: 900 m. C is an island.
const at: Record<string, [number, number]> = { "A/w": [-10, 0], "A/n1": [0, 0], "A/n2": [1, 0], "A/n3": [2, 0], "A/n4": [3, 0], p: [-10, 10], q: [100, 12], far: [0, 400], "B/e": [100, 10], "B/x": [100, 300], "C/in": [500, 500], c: [500, 510] };
const nodes = Object.entries(at).map(([id, point]): NavNode => {
  const b = id.includes("/") ? id.split("/")[0] : null;
  return { id, floorId: b ? `${b}/F01` : "outdoor", point, kind: b ? "corridor" : "outdoor" };
});
const edge = (from: string, to: string): NavGraph["edges"][number] => ({ from, to, kind: "walk", meters: Math.hypot(at[from][0] - at[to][0], at[from][1] - at[to][1]), accessible: true });
const edges = [edge("A/w", "p"), ...["1", "2", "3", "4"].map((n) => edge(`A/n${n}`, "far")), edge("far", "p"), edge("p", "q"), edge("q", "B/e"), edge("q", "B/x"), edge("C/in", "c")];
globalThis.fetch = (async (url: string) => {
  const id = url.split("/").pop()!.replace(".json", "");
  return { json: async () => (id === "campus" ? { nodes: nodes.filter((n) => n.kind === "outdoor"), edges } : { nodes: nodes.filter((n) => n.floorId.startsWith(`${id}/`)), edges: [] }) };
}) as unknown as typeof fetch;

const { placeWalks } = await import("./walks.ts");
const find = navigator({ nodes, edges } as NavGraph);
const { ends } = placeWalks(async () => find, (s) => ("kind" in s ? { id: "", floorId: s.floorId ?? "outdoor", x: s.x, z: s.z } : null));
const A = { id: "A", name: "Hall A" }, B = { id: "B", name: "Hall B" }, C = { id: "C", name: "Hall C" }, none = { id: "D", name: "Hall D" };
const spot = (x: number, z: number): PoiRef => ({ kind: "food", name: "Food", sub: "", x, z });
const xz = (s: PoiRef | { room: string }) => ("x" in s ? [s.x, s.z] : null);
const doors = (e: Awaited<ReturnType<typeof ends>>) => ("miss" in e ? e : [e.from, ...e.stops].map((s) => xz(s as PoiRef)));

test("a building as the start is left by the door with the shortest walk, not the one nearest in a straight line", async () => {
  assert.deepEqual(doors(await ends(A, [spot(100, 12)])), [at["A/w"], [100, 12]]);
});

test("as the destination it is walked to by its best door, and between two buildings both ends are", async () => {
  assert.deepEqual(doors(await ends(spot(100, 12), [A])), [[100, 12], at["A/w"]]);
  assert.deepEqual(doors(await ends(A, [B])), [at["A/w"], at["B/e"]]);
});

test("each stop is met from the one before, a building start by the first stop's walk", async () => {
  assert.deepEqual(doors(await ends(A, [B, spot(-10, 10), A])), [at["A/w"], at["B/e"], [-10, 10], at["A/w"]]);
});

test("a start carries its building's name, so the route and its link say the building", async () => {
  const e = await ends(A, [B]);
  assert.ok("from" in e);
  assert.deepEqual([e.from, e.stops[0]].map((s) => "kind" in s && [s.kind, s.name, s.floorId]), [["entrance", "Hall A", "A/F01"], ["entrance", "Hall B", "B/F01"]]);
});

test("a building with no way in, or cut off, is the miss", async () => {
  assert.deepEqual(await ends(none, [B]), { miss: 0 });
  assert.deepEqual(await ends(A, [none]), { miss: 1 });
  assert.deepEqual(await ends(A, [B, C]), { miss: 2 });
});

test("rooms and places are their own ends, with no walk looked for", async () => {
  const a = spot(0, 0), b = spot(1, 1);
  const lazy = placeWalks(() => assert.fail("the graphs are not needed"), () => null);
  assert.deepEqual(await lazy.ends(a, [b]), { from: a, stops: [b] });
});
