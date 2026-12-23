import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../../schema/floorplan";
import type { Room } from "../../../campus/floors";
import { atOnce } from "../../../paced.ts";
import { apart, boards, ranges, type Board } from "./directions.ts";
import { landmarks } from "./landmarks.ts";
import type { Row } from "./panels.ts";
import { roomSigns } from "./rooms.ts";
import { walkways, type Link } from "./ways.ts";

const ARROWS = "\u2191\u2197\u2192\u2198\u2193\u2199\u2190\u2196";
const say = (rows: Row[]) => rows.map((r) => [ARROWS[r.arrow!], ...r.parts.flatMap((p) => "text" in p ? [p.text] : [])].join(" "));
/** The sign read by who walks along (ux, uz). */
const facing = (all: Board[], ux: number, uz: number) => all.find((b) => b.ux * ux + b.uz * uz > 0.9);

/** Corridor spots 2 m apart from the crossing (0, 0): 20 m west, 20 m east, 20 m south. Rooms lie off them at the given spots, behind a door. */
function floor(rooms: Record<string, [number, number]>, extra: { nodes?: Partial<NavNode>[]; edges?: Partial<NavEdge>[] } = {}) {
  const floorId = "X/F01", nodes: NavNode[] = [], edges: NavEdge[] = [], list: Room[] = [];
  const edge = (from: string, to: string, more: Partial<NavEdge> = {}) => edges.push({ from, to, kind: "walk", meters: 2, accessible: true, ...more });
  const spot = (x: number, z: number) => `c${x},${z}`;
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, 1]]) for (let i = 2; i <= 20; i += 2) {
    nodes.push({ id: spot(dx * i, dz * i), floorId, kind: "corridor", point: [dx * i, dz * i] });
    edge(spot(dx * (i - 2), dz * (i - 2)).replace("-0", "0"), spot(dx * i, dz * i));
  }
  nodes.push({ id: "c0,0", floorId, kind: "corridor", point: [0, 0] });
  for (const e of edges) e.from = e.from.replace("-0", "0");
  for (const [label, [x, z]] of Object.entries(rooms)) {
    nodes.push({ id: label, floorId, kind: "space", point: [x, z] }, { id: "d" + label, floorId, kind: "door", point: [x, z], rot: 0 });
    list.push([label, x, z, label]);
    edge(spot(x, z), "d" + label), edge("d" + label, label);
  }
  for (const n of extra.nodes ?? []) nodes.push({ floorId, point: [0, 0], ...n } as NavNode);
  for (const e of extra.edges ?? []) edge(e.from!, e.to!, e);
  const graph: NavGraph = { nodes, edges };
  return { f: { id: floorId, rooms: list }, graph, signs: (links?: Link[]) => atOnce(boards(walkways({ id: floorId, rooms: list }, graph, links))) };
}
const ROOMS: Record<string, [number, number]> = { 101: [-6, 0], 102: [-10, 0], 103: [-14, 0], 110: [6, 0], 111: [10, 0], 112: [14, 0], 120: [0, 10], 121: [0, 14] };

test("rooms fold into ranges, and one that lies elsewhere or nobody knows where ends a range", () => {
  const rooms = [["10", 0], ["9", 0], ["9A", 0], ["11", 2], ["12", 0], ["13", null], ["14", 0]] as const;
  assert.deepEqual(ranges(rooms.map(([text, arrow]) => ({ text, arrow }))).map((r) => [r.arrow, r.from, r.to]),
    [[0, "9", "10"], [2, "11", "11"], [0, "12", "12"], [null, "13", "13"], [0, "14", "14"]]);
});

test("a crossing has a sign for each way one comes to it, and each names what lies the other ways", () => {
  const all = floor(ROOMS).signs();
  assert.deepEqual(say(facing(all, 1, 0)!.rows), ["\u2191 110 \u2013 112", "\u2192 120 \u2013 121"]);
  assert.deepEqual(say(facing(all, 0, -1)!.rows), ["\u2190 101 \u2013 103", "\u2192 110 \u2013 112"]);
  assert.ok(facing(all, 1, 0)!.x < 0, "it hangs before the crossing");
});

test("the way to a thing is the shorter walk, not the straighter line", () => {
  // the stairs stand beside the west corridor, but their door opens on the east one
  const { signs } = floor(ROOMS, { nodes: [{ id: "s", kind: "stair", point: [-4, -2] }], edges: [{ from: "s", to: "c4,0", meters: 9 }, { from: "s", to: "c-20,0", meters: 9 }] });
  assert.deepEqual(say(facing(signs(), 0, -1)!.rows), ["\u2190 101 \u2013 103", "\u2192 110 \u2013 112", "\u2192 Stairs"]);
});

test("no sign points through a locked door or a room, or to an emergency exit", () => {
  const nodes: Partial<NavNode>[] = [
    { id: "door", kind: "door", point: [8, 0] }, { id: "lift", kind: "elevator", point: [8, 2] },
    { id: "alarm", kind: "exit", out: "emergency", point: [20, 0] }, { id: "stair", kind: "stair", point: [10, 4] },
  ];
  const { signs } = floor(ROOMS, { nodes, edges: [
    { from: "c8,0", to: "door", locked: true }, { from: "door", to: "lift", locked: true }, { from: "c20,0", to: "alarm" }, { from: "111", to: "stair" },
  ] });
  assert.deepEqual(say(facing(signs(), 0, -1)!.rows), ["\u2190 101 \u2013 103", "\u2192 110 \u2013 112"]);
  const out = floor(ROOMS, { nodes: [{ id: "way", kind: "exit", out: "exit", point: [20, 0] }], edges: [{ from: "c20,0", to: "way" }] });
  assert.ok(say(facing(out.signs(), 0, -1)!.rows).includes("\u2192 Exit"), "a door that only lets people out is a way out");
});

test("a link is signed with the next building's name", () => {
  const { signs } = floor(ROOMS);
  const rows = say(facing(signs([{ name: "Science Theatres", at: { x: 22, z: 0 }, inner: { x: 20, z: 0 } }]), 0, -1)!.rows);
  assert.ok(rows.includes("\u2192 To Science Theatres"));
});

test("a sign that repeats the one before it is left out", () => {
  const at = (x: number, rows: Row[], ux = 1): Board => ({ x, z: 0, ux, uz: 0, rows });
  const same: Row[] = [{ arrow: 0, parts: [{ text: "101" }] }], other: Row[] = [{ arrow: 2, parts: [{ text: "101" }] }];
  assert.equal(apart([at(0, same), at(20, same)]).length, 1);
  assert.equal(apart([at(0, same), at(20, other)]).length, 2);
  assert.equal(apart([at(0, same), at(20, same, -1)]).length, 2, "read from the other side");
  assert.equal(apart([at(0, same), at(50, same)]).length, 2, "far enough to be told again");
});

test("a door across a corridor says what is behind it, on both sides", () => {
  // drawn beside the path from (8, 0) to (10, 0), and hung off the nearer spot alone, as the graph has them
  const { signs } = floor({ 101: [-6, 0], 111: [10, 0], 112: [14, 0] }, { nodes: [{ id: "across", kind: "door", point: [8.6, 0], rot: Math.PI / 2, w: 2 }], edges: [{ from: "across", to: "c8,0", meters: 0.6 }] });
  const over = signs().filter((b) => Math.abs(b.x - 8.6) < 0.5);
  assert.deepEqual(over.map((b) => [Math.round(b.ux), ...say(b.rows)]), [[1, "\u2191 111 \u2013 112"], [-1, "\u2191 101"]]);
});

test("a long corridor without crossings is signed too, both ways", () => {
  const id = "X/F01", at = Array.from({ length: 21 }, (_, i) => 2 * i);
  const rooms: Room[] = [["101", 0, 2, "r0"], ["140", 40, 2, "r40"]];
  const graph: NavGraph = {
    nodes: [...at.map((x): NavNode => ({ id: "c" + x, floorId: id, kind: "corridor", point: [x, 0] })), ...rooms.map(([, x, z, r]): NavNode => ({ id: r, floorId: id, kind: "space", point: [x, z] }))],
    edges: [...at.slice(1).map((x): NavEdge => ({ from: "c" + (x - 2), to: "c" + x, kind: "walk", meters: 2, accessible: true })), ...[0, 40].map((x): NavEdge => ({ from: "c" + x, to: "r" + x, kind: "walk", meters: 2, accessible: true }))],
  };
  const all = atOnce(boards(walkways({ id, rooms }, graph)));
  for (const [ux, text] of [[1, "\u2191 140"], [-1, "\u2191 101"]] as const) {
    const mine = all.filter((b) => b.ux === ux);
    assert.ok(mine.length > 0 && mine.length < 4);
    for (const b of mine) assert.deepEqual(say(b.rows), [text]);
  }
});

test("stairs carry the floor number and the building", () => {
  const { f, graph } = floor({}, { nodes: [{ id: "s", kind: "stair", point: [4, 3] }, { id: "ds", kind: "door", point: [4, 1], rot: 0 }], edges: [{ from: "s", to: "ds" }, { from: "ds", to: "c4,0" }] });
  const { boards } = landmarks(f, graph, { code: "MS", name: "Mathematical Sciences", level: "02" }, "#000");
  assert.deepEqual(boards.map((b) => b.front), [{ marks: [{ icon: "stair" }, { text: "2" }],
    rows: [{ parts: [{ text: "MS" }] }, { parts: [{ text: "Mathematical Sciences" }], size: 0.7 }] }]);
});

test("only the current floor's drawn room-to-corridor doors have signs", () => {
  const f: Parameters<typeof roomSigns>[0] = { id: "MS/F02", rooms: [["203A", 2, 2, "room"]] };
  const graph: NavGraph = {
    nodes: ["drawn", "guessed", "other", "private"].map((id) => ({
      id, kind: "door", point: [4, 2], floorId: id === "other" ? "MS/F03" : f.id, rot: id === "guessed" ? undefined : Math.PI / 2,
    })),
    edges: ["drawn", "drawn", "guessed", "other", "private"].map((to) => ({
      from: "room", to, kind: "walk", accessible: true, meters: 1, room: to === "private" ? true : undefined,
    })),
  };
  const { plates: signs } = roomSigns(f, graph, "#000");
  assert.equal(signs.length, 1);
  assert.deepEqual(signs[0].front?.rows, [{ parts: [{ text: "203A" }] }]);
  assert.ok(signs[0].x > 4);
  assert.equal(signs[0].z, 2);
});
