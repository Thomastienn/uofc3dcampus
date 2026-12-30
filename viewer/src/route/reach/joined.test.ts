import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import { merge, navigator } from "../nav.ts";
import { BEST } from "../prefs.ts";
import { joined } from "./joined.ts";

const search = (nav: NavGraph) => {
  const p = navigator(nav).prices({ id: "", floorId: "outdoor", x: 0, z: 0 }, { ...BEST, rooms: 0 })!;
  return (closed: Iterable<string> = []) => { const c = new Set(closed), r = joined(p, (b) => c.has(b)); return { ...r, ways: r.ways.map((w) => w.map((v) => nav.nodes[v].id).sort().join(" ")).sort() }; };
};
const node = (id: string, kind: NavNode["kind"] = "corridor"): NavNode => ({ id, floorId: kind === "outdoor" ? "outdoor" : `${id[0]}/1`, point: [0, 0], kind });
const edge = (from: string, to: string, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: from[0] === to[0] ? "walk" : "building_link", meters: 5, accessible: true, ...more });

// A - B - C in a row, C - D behind a card door, E only across the ground
const row: NavGraph = {
  nodes: [node("A/1"), node("A/2"), node("A/dead"), node("B/1"), node("B/2"), node("C/1"), node("C/2"), node("D/1"), node("E/x", "exit"), node("E/1"), node("A/x", "exit"), node("o", "outdoor")],
  edges: [edge("A/1", "A/2"), edge("A/2", "A/dead"), edge("A/2", "B/1"), edge("B/1", "B/2"), edge("B/2", "C/1"), edge("C/1", "C/2"), edge("C/2", "D/1", { locked: true }),
    edge("A/1", "A/x"), edge("A/x", "o", { kind: "walk" }), edge("o", "E/x", { kind: "walk" }), edge("E/x", "E/1")],
};

test("buildings are joined by indoor walks alone: not across the ground, not through a card door", () => {
  assert.deepEqual(search(row)(), { groups: [["A", "B", "C"]], ways: ["A/2 B/1", "B/1 B/2", "B/2 C/1"] });
});

test("a closed building is not walked through, nor joined to any", () => {
  assert.deepEqual(search(row)(["C"]).groups, [["A", "B"]]);
  assert.deepEqual(search(row)(["B"]), { groups: [], ways: [] });
});

test("on the campus graph a joined group's ways are one piece that touches each of its buildings, by day and with buildings closed", () => {
  const dir = new URL("../../../../data/", import.meta.url), read = (f: string) => JSON.parse(readFileSync(new URL(f, dir), "utf8"));
  const find = search(merge(readdirSync(new URL("graph/", dir)).filter((f) => f !== "inputs.json").map((f) => read(`graph/${f}`)))), all: string[] = read("campus.json").buildings.map((b: { id: string }) => b.id);
  // what is shut on a Saturday in July by the hours of December 2026, and the library with it
  const day = find(), saturday = find("TFDL AD BI CC CCIT CDC CSB CWPH HDL HMRB HNSC MEB MT OVC PP TI".split(" "));
  assert.ok(day.groups[0].includes("TFDL") && day.groups[0].includes("ENF"));
  assert.ok(saturday.groups.length > 1 && !saturday.groups.flat().includes("TFDL"));
  assert.deepEqual(find(all), { groups: [], ways: [] });
  for (const { groups, ways } of [day, saturday]) {
    const root = new Map<string, string>(), top = (v: string): string => { const r = root.get(v) ?? v; return r === v ? v : top(r); };
    for (const w of ways) { const [a, b] = w.split(" "); root.set(a, root.get(a) ?? a), root.set(b, root.get(b) ?? b), root.set(top(a), top(b)); }
    const pieces = new Map<string, Set<string>>();
    for (const v of root.keys()) pieces.set(top(v), (pieces.get(top(v)) ?? new Set()).add(v.split("/")[0]));
    assert.deepEqual([...pieces.values()].map((p) => [...p].sort().join()).sort(), groups.map((g) => g.join()).sort());
  }
});
