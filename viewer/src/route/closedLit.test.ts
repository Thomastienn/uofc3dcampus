// Routes round closed construction areas (NavEdge.closed), and Lit paths (NavEdge.lit, Prefs.dark).
import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph } from "../../../schema/floorplan";
import { navigator, type Prefs } from "./nav.ts";
import { BEST, LIT, PRESETS, presetOf, presetPrefs, readRoute } from "./prefs.ts";
import { reachFrom } from "./reach/search.ts";

const node = (id: string, x = 0) => ({ id, floorId: "outdoor", point: [x, 0] as [number, number], kind: "outdoor" as const });
const edge = (from: string, to: string, meters: number, more: Partial<NavEdge> = {}): NavEdge => ({ from, to, kind: "walk", meters, accessible: true, ...more });
const at = (id: string) => ({ id, floorId: "outdoor", x: 0, z: 0 });
const nodes = ["A", "Z1", "Z2", "B", "R"].map((id, i) => node(id, i * 10));
const zone = { closed: "Lot 13 Closed" };
const ids = (nav: NavGraph, a: string, b: string, p: Prefs = BEST) => { const r = navigator(nav)(at(a), at(b), p)!; return [r.nodes.map((n) => n.id).join(""), r.areas] as const; };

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

test("Lit paths: off, a lamp changes nothing; on, the way with lamps is taken while it is under three times as long", () => {
  const nav = (lit: number): NavGraph => ({ nodes, edges: [edge("A", "Z1", 50), edge("Z1", "B", 50), edge("A", "R", lit / 2, { lit: true }), edge("R", "B", lit / 2, { lit: true })] });
  const on = { ...BEST, dark: LIT };
  assert.deepEqual([BEST, { ...BEST, dark: 0 }].map((p) => ids(nav(120), "A", "B", p)[0]), ["AZ1B", "AZ1B"]);
  assert.deepEqual([120, 290, 310].map((m) => ids(nav(m), "A", "B", on)[0]), ["ARB", "ARB", "AZ1B"]);
  const r = navigator(nav(310))(at("A"), at("B"), on)!;
  assert.deepEqual([r.meters, r.dark], [100, 100]);
  assert.equal(navigator(nav(120))(at("A"), at("B"), on)!.dark, 0);
});

test("Lit paths is saved, no preset turns it on or off, and it does not make a preset custom", () => {
  assert.ok(PRESETS.every((p) => !p.prefs.dark));
  assert.equal(readRoute(() => JSON.stringify({ prefs: { stairs: 0 } })).prefs.dark, undefined);
  assert.equal(readRoute(() => JSON.stringify({ prefs: { ...BEST, dark: LIT } })).prefs.dark, LIT);
  assert.equal(readRoute(() => JSON.stringify({ prefs: { dark: -1 } })).prefs.dark, undefined);
  for (const { id } of PRESETS) assert.equal(presetPrefs(id, { ...BEST, dark: LIT }, "weather").prefs.dark, LIT);
  assert.equal(presetOf({ ...BEST, dark: LIT }), "best");
});
