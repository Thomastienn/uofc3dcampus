import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import { ahead, along, fenced } from "./avoid.ts";

const node = (id: string, x: number, z = 0, floorId = "F1"): NavNode => ({ id, floorId, point: [x, z], kind: "corridor" });
const ids = (nodes: NavNode[]) => nodes.map((n) => n.id).join("");

test("ahead starts at the node behind the walker, also where the line drawn skips the graph's nodes or passes them twice", () => {
  const nodes = [0, 10, 20, 30, 40, 50, 60].map((x, i) => node("abcdefg"[i], x)), cum = [0, 60];
  const straight = [nodes[0], nodes[6]]; // a hall pulled straight: only its ends are left
  assert.equal(ids(ahead(nodes, straight, cum, 25, 20)), "cde"); // c is 20 m along, e 40; not from a, the last one drawn
  assert.equal(ids(ahead(nodes, straight, cum, 25, 1)), "cd"); // one edge at least
  assert.equal(ids(ahead(nodes, straight, cum, 59, 40)), "fg");
  // there and back, 12 m on from its far end d: past the second c, not the first
  const [a, b, c, d] = nodes, back = [a, b, c, d, c, b, a];
  assert.deepEqual(ahead(back, [a, { ...b, id: "b~0" }, { ...b, id: "b~1" }, d, a], [0, 9, 11, 30, 60], 42, 20), back.slice(4));
});

test("a floor's fences count as walls of it, another floor's do not, and outdoors there are none", () => {
  const walls = Float32Array.of(0, 5, 9, 5), fences = new Map([["e", { floorId: "F1", line: [1, 2, 3, 4] as [number, number, number, number] }], ["f", { floorId: "F2", line: [6, 6, 7, 7] as [number, number, number, number] }]]);
  assert.deepEqual([...fenced("F1", walls, fences.values())!], [0, 5, 9, 5, 1, 2, 3, 4]);
  assert.equal(fenced("F3", walls, fences.values()), walls);
  assert.equal(fenced("F1", undefined, fences.values()), undefined);
});

test("along closes every line of the same hall, not the way back, a hall crossing it, one that forks off or one behind a wall", () => {
  const nodes = [node("back", -10), node("a", 0), node("b", 20), node("c", 40), node("on", 50), // the stretch is a - b - c
    node("p", 1, 2), node("q", 39, 2), node("z", 24, 2.2), // its other lines: p - q beside it, b - z - c off to a side and in again
    node("n", 20, -9), node("s", 20, 9), // a hall across it at b
    node("f", 4, -3), // one that forks off at a, at 37 degrees
    node("u", 1, 3.5), node("v", 39, 3.5), node("up", 1, 1, "F2"), node("far", 39, 1, "F2")];
  const edge = (e: string): NavEdge => { const [from, to] = e.split("-"); return { from, to, kind: "walk", meters: 1, accessible: true }; };
  const open = ["back-a", "c-on", "n-b", "b-s", "a-f", "u-v", "up-far"], shut = ["a-b", "c-b", "p-q", "b-z", "z-c"];
  const nav: NavGraph = { nodes, edges: [...open, ...shut].map(edge) }, wall = Float32Array.of(-5, 2.8, 45, 2.8);
  const closed = along(nav, nodes.slice(1, 4), (id) => (id === "F1" ? wall : undefined));
  assert.deepEqual(closed.map(([e]) => `${e.from}-${e.to}`).sort(), [...shut].sort());
  assert.deepEqual(closed[0][1], { floorId: "F1", line: [0, 0, 20, 0] });
  assert.ok(!along(nav, nodes.slice(1, 4), () => undefined).some(([e]) => e.from === "p"), "outdoors the walkway 2 m beside it is a way round");
});
