import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode, OsmTags } from "../../../schema/floorplan";
import { barrier, groundSay } from "./ground.ts";
import { navigator, type Prefs } from "./nav.ts";
import { BEST } from "./prefs.ts";

const stepFree: Prefs = { ...BEST, stairs: Infinity };
const node = (id: string, more: Partial<NavNode> = {}): NavNode => ({ id, floorId: "outdoor", point: [0, 0], kind: "outdoor", ...more });
const walk = (from: string, to: string, meters: number, way?: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", meters, accessible: true, way, ...more });
const foot = { highway: "footway" };
/** The ids walked from A to B on p. */
const path = (nav: NavGraph, p: Prefs) => navigator(nav)({ id: "A", floorId: "", x: 0, z: 0 }, { id: "B", floorId: "", x: 0, z: 0 }, p)!;
const ids = (nav: NavGraph, p: Prefs) => path(nav, p).nodes.map((n) => n.id).join(" ");

/** A to B over kerb K in 20 m, or round by R in 60 m. */
const corner = (kerb: OsmTags | undefined): NavGraph => ({
  nodes: [node("A"), node("B"), node("K", { osm: kerb }), node("R")],
  edges: [walk("A", "K", 10, 1), walk("K", "B", 10, 1), walk("A", "R", 30, 2), walk("R", "B", 30, 2)],
  ways: { 1: foot, 2: foot },
});

test("a step-free route goes round a raised kerb, not round one whose height is unknown or lowered", () => {
  assert.equal(ids(corner({ barrier: "kerb", kerb: "raised" }), stepFree), "A R B");
  assert.equal(ids(corner({ barrier: "kerb" }), stepFree), "A K B");
  assert.equal(ids(corner({ barrier: "kerb", kerb: "lowered" }), stepFree), "A K B");
  assert.equal(ids(corner(undefined), stepFree), "A K B");
  assert.equal(ids(corner({ barrier: "kerb", kerb: "raised" }), BEST), "A K B"); // on foot it is nothing
});

test("with no other way the raised kerb is taken, and said", () => {
  const nav = corner({ barrier: "kerb", kerb: "raised" });
  const r = path({ ...nav, edges: nav.edges.slice(0, 2) }, stepFree);
  assert.equal(r.nodes.length, 3);
  assert.deepEqual(groundSay(r.ground, true).map((l) => l.text), ["Passes a raised kerb: no other way nearby"]);
  assert.deepEqual(groundSay(r.ground, false), []);
});

test("a step-free route leaves by another door than a wheelchair=no one, and takes a limited one only when the rest is longer", () => {
  const hall = (door: OsmTags | undefined, round: number): NavGraph => ({
    nodes: [node("A", { floorId: "X/F01", kind: "corridor" }), node("D", { floorId: "X/F01", kind: "exit", osm: door }), node("E", { floorId: "X/F01", kind: "exit" }), node("B")],
    edges: [walk("A", "D", 5), walk("D", "B", 5), walk("A", "E", round), walk("E", "B", round)],
  });
  const no = { entrance: "yes", wheelchair: "no" }, limited = { entrance: "yes", wheelchair: "limited" };
  assert.equal(ids(hall(no, 100), stepFree), "A E B");
  assert.equal(ids(hall({ entrance: "yes" }, 100), stepFree), "A D B"); // no tag: unknown, not blocked
  assert.equal(ids(hall(limited, 20), stepFree), "A E B");
  assert.equal(ids(hall(limited, 100), stepFree), "A D B");
  assert.equal(ids(hall(no, 100), BEST), "A D B");
});

test("a way tagged wheelchair=no is gone round however many pieces it is drawn in; loose ground counts double", () => {
  const way = (t: OsmTags, round: number): NavGraph => ({
    nodes: [node("A"), node("M"), node("B"), node("R")],
    edges: [walk("A", "M", 10, 1), walk("M", "B", 10, 1), walk("A", "R", round, 2), walk("R", "B", round, 2)],
    ways: { 1: { ...foot, ...t }, 2: foot },
  });
  assert.equal(ids(way({ wheelchair: "no" }, 900), stepFree), "A R B");
  assert.equal(ids(way({ wheelchair: "no" }, 1100), stepFree), "A M B");
  assert.equal(ids(way({ surface: "dirt" }, 15), stepFree), "A R B");
  assert.equal(ids(way({ surface: "dirt" }, 25), stepFree), "A M B");
  assert.equal(ids(way({ surface: "dirt" }, 15), BEST), "A M B");
});

test("a covered walkway is half as bad to someone staying in from the weather", () => {
  const nav = (t: OsmTags): NavGraph => ({ nodes: [node("A"), node("M"), node("B"), node("R")],
    edges: [walk("A", "M", 11, 1), walk("M", "B", 11, 1), walk("A", "R", 10, 2), walk("R", "B", 10, 2)], ways: { 1: { ...foot, ...t }, 2: foot } });
  assert.equal(ids(nav({ covered: "yes" }), { ...BEST, outdoor: 2 }), "A M B");
  assert.equal(ids(nav({ covered: "yes" }), BEST), "A R B");
  assert.equal(ids(nav({}), { ...BEST, outdoor: 2 }), "A R B");
  assert.deepEqual(groundSay(path(nav({ covered: "yes" }), { ...BEST, outdoor: 2 }).ground, false).map((l) => l.text), ["22 m of the way outside is covered"]);
});

test("what is not in the way of a walker is no barrier", () => {
  assert.equal(barrier({ highway: "bus_stop", kerb: "raised" }), null); // the platform's edge
  assert.equal(barrier({ kerb: "raised", wheelchair: "yes" }), null);
  // along a road past a crossing with raised kerbs
  const nav = corner({ highway: "crossing", kerb: "raised", crossing: "unmarked" });
  nav.ways![1] = { highway: "service" };
  assert.equal(ids(nav, stepFree), "A K B");
  assert.deepEqual(path(nav, stepFree).ground, []);
});

test("steps and crossings are said as far as the tags go", () => {
  const nav: NavGraph = {
    nodes: [node("A"), node("S", { osm: { highway: "crossing", "crossing:signals": "yes" } }), node("U", { osm: { highway: "crossing", crossing: "marked" } }), node("V"), node("W"), node("B")],
    edges: [walk("A", "S", 5, 1), walk("S", "U", 5, 1), walk("U", "V", 5, 1), walk("V", "W", 4, 2, { accessible: false }), walk("W", "B", 4, 3, { accessible: false })],
    ways: { 1: foot, 2: { highway: "steps", step_count: "15", handrail: "yes" }, 3: { highway: "steps" } },
  };
  const said = (n: NavGraph) => groundSay(path(n, BEST).ground, false).map((l) => l.text);
  assert.deepEqual(said(nav), ["2 sets of steps outside, at least 15 steps, handrail on 1", "2 road crossings: 1 with signals, 1 not known"]);
  nav.ways![3] = foot;
  assert.equal(said(nav)[0], "Outside: 15 steps, handrail");
});
