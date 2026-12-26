import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavGraph, NavNode } from "../../../../schema/floorplan";
import type { PoiRef, RoomRef } from "../../ui/store.ts";
import type { Lot } from "../../map/places/parking/parking.ts";
import { navigator } from "../nav.ts";
import { BEST } from "../prefs.ts";
import "../../dev/nodeImports.ts";

// Building AB on a walkway, two doors onto it: e by the station's side, w by the lots'. Outdoor steps lie between the station and e, with a
// longer way round them. The permit lot is nearer than the visitors'.
//   station - s1 =steps= s2 - AB/e - AB/hall (stair) AB/up - room   AB/hall - AB/w - v - permit, visitor
const at: Record<string, [number, number]> = { st: [400, 0], s1: [200, 0], s2: [180, 0], round: [190, 150], "AB/e": [20, 0], "AB/hall": [0, 0], "AB/w": [-20, 0], v: [-60, 0], far: [-160, 0] };
const nodes = Object.entries(at).map(([id, point]): NavNode => ({ id, floorId: id.includes("/") ? "AB/F01" : "outdoor", point, kind: /\/[ew]$/.test(id) ? "exit" : id.includes("/") ? "corridor" : "outdoor" }));
const edge = (from: string, to: string, more = {}): NavGraph["edges"][number] => ({ from, to, kind: "walk", meters: Math.hypot(at[from][0] - at[to][0], at[from][1] - at[to][1]), accessible: true, ...more });
const edges = [edge("st", "s1"), edge("s1", "s2", { way: 7, accessible: false, kind: "stair" }), edge("s1", "round"), edge("round", "s2"), edge("s2", "AB/e"), edge("AB/e", "AB/hall"), edge("AB/hall", "AB/w"), edge("AB/w", "v"), edge("v", "far")];
const graph = { nodes, edges, ways: { 7: { highway: "steps", step_count: "12" } } } as unknown as NavGraph;
globalThis.fetch = (async (url: string) => ({ json: async () => (url.includes("campus") ? graph : { nodes: nodes.filter((n) => n.floorId !== "outdoor"), edges: [] }) })) as unknown as typeof fetch;
// a canvas that draws nothing
const canvas = { getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }), toDataURL: () => "data:," };
Object.assign(document, { createElement: () => canvas });

const { findSheet } = await import("./ways.ts");
const { placeWalks } = await import("../walks.ts");
const { bind, ui } = await import("../../ui/store.ts");
const kind = (more: Partial<Lot["kinds"][number]>) => ({ id: "hourly", label: "Hourly", detail: "", public: "always", rate: null, ...more }) as Lot["kinds"][number];
const lot = (name: string, x: number, kinds: Lot["kinds"]) => ({ name, x, z: 0, kinds }) as unknown as Lot;
const lots = [lot("Lot 9", -60, [kind({ public: "no" }), kind({ id: "motorcycle" })]), lot("Lot 1", -160, [kind({})])];
const station: PoiRef = { kind: "station", name: "University station", sub: "Train station", x: 400, z: 0 };
bind({ search: () => [station] } as never);

let find = navigator(graph);
const navPlace = (s: PoiRef | RoomRef) =>("kind" in s ? { id: "", floorId: s.floorId ?? "outdoor", x: s.x, z: s.z } : { id: "AB/hall", floorId: "AB/F01", x: 0, z: 0 });
const sheet = (to: RoomRef | { id: string; name: string }, stepFree = false, parking: Lot[] = lots) => {
  ui.set({ buildings: [{ id: "AB", name: "Art Building" }] as never, parking: { lots: parking } as never });
  const prefs = stepFree ? { ...BEST, stairs: Infinity } : BEST;
  return findSheet(to, { find, navPlace: navPlace as never, prefs, walks: placeWalks(async () => find, navPlace as never, prefs), graph, triangles: () => {},
    told: async (path) => ({ path, steps: [{ kind: "enter", text: "Enter AB on the east side", i: 0, end: 0 }, { kind: "arrive", text: "Arrive", i: 1, end: 1 }], guess: false }) });
};
const room: RoomRef = { b: "AB", bName: "Art Building", f: "AB/F01", level: "01", room: "101" } as RoomRef;

test("a room gets a way from the train, from the nearest lot a visitor may use, and from its nearest door", async () => {
  const { ways, missing, map } = await sheet(room);
  assert.deepEqual(ways.map((w) => [w.from, w.title]), [["station", "University station"], ["lot", "Lot 1 parking"], ["door", "the nearest door"]]);
  assert.deepEqual(missing, []);
  assert.deepEqual(ways.map((w) => w.line[0]), [at.st, at.far, ways[2].line[0]]);
  assert.equal(ways[0].minutes, 5);
  assert.equal(map!.from.length, 3);
});

test("stairs outside are said, and a step-free way goes round them", async () => {
  const said = (s: Awaited<ReturnType<typeof sheet>>) => s.ways[0].turns.some((t) => t.kind === "steps");
  const [usual, free] = [await sheet(room), await sheet(room, true)];
  assert.ok(said(usual));
  assert.ok(!said(free) && free.ways[0].minutes > usual.ways[0].minutes);
  assert.ok(!usual.ways[1].turns.some((t) => t.kind === "steps"));
});

test("a building's own sheet has no way from its door, and a start with no way is said", async () => {
  const { ways, missing } = await sheet({ id: "AB", name: "Art Building" }, false, [lots[0]]);
  assert.deepEqual(ways.map((w) => w.from), ["station"]);
  assert.deepEqual(missing, ["visitor parking"]);
});

test("a door that needs a card is said, one no source shows to be public as a maybe, a public one not at all", async () => {
  const says = async (exit: Partial<NavNode>, door: Partial<NavGraph["edges"][number]> = {}) => {
    find = navigator({ ...graph, nodes: nodes.map((n) => (n.kind === "exit" ? { ...n, ...exit } : n)), edges: edges.map((e) => (e.from === "AB/e" || e.to === "AB/w" ? { ...e, ...door } : e)) });
    return (await sheet(room)).ways[0].turns.flatMap((t) => (t.kind === "note" ? [t.text] : []));
  };
  assert.deepEqual(await says({ public: true }), []);
  assert.deepEqual(await says({}), ["A door may need a card: ask your host"]);
  assert.deepEqual(await says({}, { locked: true }), ["Card door: ask your host to meet you there"]);
});
