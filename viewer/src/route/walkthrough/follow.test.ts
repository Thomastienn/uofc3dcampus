import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavNode } from "../../../../schema/floorplan";
import { fakeFix } from "../../map/location/gps.ts";
import { ui, type PoiRef } from "../../ui/store.ts";
import { gpsFollow, nearestOnRoute, snapFix } from "./follow.ts";
import { track } from "./walk.ts";

// east 100 m on floor A/1, up a 4 m stair, then back west 100 m on A/2 right above the first leg
const t = track([[0, 0, 0], [100, 0, 0], [100, 4, 0], [0, 4, 0]]);
const floors = ["A/1", "A/1", "A/2", "A/2"];
const HERE: PoiRef = { kind: "here", name: "", sub: "", x: 0, z: 0 };
const fix = (x: number, z: number, accuracy = 10) => ({ x, z, accuracy });

test("nearestOnRoute: projects onto segments, limited by distance along and by floor", () => {
  assert.deepEqual(nearestOnRoute(t, floors, 30, 5, -Infinity, Infinity, "A/1"), { s: 30, d: 5 });
  assert.deepEqual(nearestOnRoute(t, floors, 30, 5, -Infinity, Infinity, "A/2"), { s: 174, d: 5 });
  assert.equal(nearestOnRoute(t, floors, 30, 5, 0, 50, "A/2"), null);
});

test("snapFix: near the last spot first, whole route as fallback, off only for good fixes", () => {
  assert.equal(snapFix(t, floors, fix(30, 5), null, null), 30); // first fix: whole route, the first leg wins the tie
  assert.equal(snapFix(t, floors, fix(90, 5), 174, null), 114); // near s=174 the upper leg wins
  assert.equal(snapFix(t, floors, fix(30, 5), 30, "A/2"), 174); // tracked floor: the upper leg only
  assert.equal(snapFix(t, floors, fix(30, 40, 20), 30, null), "off");
  assert.equal(snapFix(t, floors, fix(30, 40, 30), 30, null), null); // 30 m off with a 30 m fix: cannot tell
  assert.equal(snapFix(t, floors, fix(30, 5, 80), 30, null), null);
});

test("only a fix that was on the route can leave it: 8 s off it finds a new one, but not on a walk planned from elsewhere", (c) => {
  c.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const start = (from: PoiRef) => ui.set({ route: { busy: false, msg: "", from, to: HERE, stops: [HERE], listed: false, loop: false } });
  start({ ...HERE, kind: "stop" });
  const from: PoiRef[] = [];
  let walk = { nodes: floors.map((floorId) => ({ floorId }) as NavNode), track: t, s: 0, playing: false };
  gpsFollow({ walk: () => walk, scrub() {}, pin() {}, floor: () => null, route: async (f) => void from.push(f), setView() {} });
  const at = (x: number, z: number) => (c.mock.timers.tick(5000), fakeFix(x, z));
  at(30, 300), at(30, 300), at(30, 300), at(30, 300);
  assert.equal(from.length, 0);
  at(30, 2), at(30, 40);
  walk = { ...walk }; // the same route, priced again while they are off it
  at(30, 40), at(30, 40), at(30, 40);
  assert.deepEqual(from.map((f) => [f.x, f.z].map(Math.round)), [[30, 40]]);
});

test("a route from the user's own place finds a new one when they walk off, though no fix was ever on it", (c) => {
  c.mock.timers.enable({ apis: ["Date"], now: Date.now() + 60_000 });
  ui.set({ route: { busy: false, msg: "", from: { ...HERE }, to: HERE, stops: [HERE], listed: false, loop: false } });
  const from: PoiRef[] = [];
  const walk = { nodes: floors.map((floorId) => ({ floorId }) as NavNode), track: t, s: 0, playing: false };
  gpsFollow({ walk: () => walk, scrub() {}, pin() {}, floor: () => null, route: async (f) => void from.push(f), setView() {} });
  for (let i = 0; i < 3; i++) c.mock.timers.tick(5000), fakeFix(30, 300);
  assert.equal(from.length, 1);
});

test("the user walks a route from their own place, or one a fix was on; one planned from elsewhere they do not", () => {
  const start = (from: PoiRef) => ui.set({ route: { busy: false, msg: "", from, to: HERE, stops: [HERE], listed: false, loop: false } });
  let walk = { nodes: floors.map((floorId) => ({ floorId }) as NavNode), track: t, s: 0, playing: false };
  const follow =gpsFollow({ walk: () => walk, scrub() {}, pin() {}, floor: () => null, route: async () => {}, setView() {} });
  start({ ...HERE, kind: "stop" });
  fakeFix(50, 200);
  assert.ok(!follow.walking());
  fakeFix(50, 2);
  assert.ok(follow.walking());
  ui.set({ route: { ...ui.get().route!, busy: true }, walk: null }); // found again, from the same start
  assert.ok(follow.walking());
  start({ ...HERE, kind: "stop" });
  assert.ok(!follow.walking(), "another route");
  start({ ...HERE });
  assert.ok(follow.walking(), "no fix needed: it starts at the user");
  fakeFix(50, 2);
  assert.ok(follow.walking());
  walk = { ...walk, track: track([[0, 0, 0], [100, 0, 0]]), nodes: walk.nodes.slice(0, 2) };
  fakeFix(90, 2);
  assert.ok(follow.walking());
  fakeFix(97, 2);
  assert.ok(!follow.walking(), "they are there");
  ui.set({ route: null });
  assert.ok(!follow.walking());
});
