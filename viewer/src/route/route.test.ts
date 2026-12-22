import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";
import { Group, PerspectiveCamera } from "three";
import type { NavGraph, NavNode } from "../../../schema/floorplan";
import type { CampusScene } from "../campus/scene.ts";
import type { Stage } from "../stage.ts";
import { ui, type PoiRef } from "../ui/store.ts";
import { track } from "./walkthrough/walk.ts";

// route.ts is written for the bundler: its imports have no ".ts". The furniture meshes behind the line's storey height need a real one
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.endsWith("/interior/propMeshes")) return { url: "data:text/javascript,export const STOREY = 4", shortCircuit: true };
    try {
      return next(spec, ctx);
    } catch (e) {
      if (!spec.startsWith(".")) throw e;
      return next(`${spec}.ts`, ctx);
    }
  },
});
const el = () => ({ style: {}, classList: { toggle() {} }, setAttribute() {}, addEventListener() {}, remove() {}, ownerDocument: { defaultView: { Element: class {} } } });
Object.assign(globalThis, { location: { search: "" }, document: { createElement: el } });
const { router } = await import("./route.ts");

// Walkways: a straight one a - b - c - d, 50 m between, and a longer one round b - c by n
const at = { a: [0, 0], b: [50, 0], c: [100, 0], d: [150, 0], n: [75, 40] } as const;
const nodes = Object.entries(at).map(([id, [x, z]]): NavNode => ({ id, floorId: "outdoor", point: [x, z], kind: "outdoor" }));
const edges: NavGraph["edges"] = ["ab", "bc", "cd", "bn", "nc"].map(([a, b]) => {
  const [p, q] = [at[a as "a"], at[b as "a"]];
  return { from: a, to: b, kind: "walk", meters: Math.hypot(p[0] - q[0], p[1] - q[1]), accessible: true };
});
const spot = (id: keyof typeof at): PoiRef => ({ kind: "food", name: id, sub: "", x: at[id][0], z: at[id][1] });

let down = false;
globalThis.fetch = (async () => {
  if (down) throw new TypeError("Failed to fetch");
  return { json: async () => ({ nodes, edges }) };
}) as unknown as typeof fetch;

function setup() {
  let walk: NavNode[] | null = null;
  const st = { scene: new Group(), camera: new PerspectiveCamera(), labels: { domElement: el() }, y: () => 0, redraw() {} } as unknown as Stage;
  const campus = { ids: () => [], floor: () => undefined, buildingOf: () => undefined, nodeY: () => 0 } as unknown as CampusScene;
  const route = router(st, campus, { startWalk: (n) => void (walk = n), endWalk: () => void (walk = null), select() {}, showFloor() {}, fill: async () => {}, look() {}, frame() {}, stairs: async () => () => [] });
  /** The walker s metres along, as avoidAhead gets it. */
  const walker = (s: number) => ({ nodes: walk!, track: track(walk!.map((n) => [n.point[0], 0, n.point[1]])), s });
  return { route, walker, ids: () => walk?.map((n) => n.id).join("") };
}
beforeEach(() => ui.set({ route: null }));
const names = () => ui.get().route!.stops.map((s) => (s as PoiRef).name);

test("a dropped download is asked for again by the next route", async () => {
  const { route, ids } = setup();
  down = true;
  await route.to(spot("a"), spot("d"));
  assert.equal(ids(), undefined);
  down = false;
  await route.to(spot("a"), spot("d"));
  assert.equal(ids(), "abcd");
});

test("clear during a search leaves no route", async () => {
  const { route, ids } = setup();
  const found = route.to(spot("a"), spot("d"));
  assert.ok(ui.get().route!.busy);
  route.clear();
  await found;
  assert.deepEqual([ui.get().route, ids()], [null, undefined]);
});

test("other ways are still offered when a preset is picked during the search", async () => {
  const { route } = setup(), { prefs, pace } = ui.get();
  route.setPrefs({ ...prefs, outdoor: 1 }, pace, "hand");
  route.to(spot("a"), spot("d"));
  route.setPrefs({ ...prefs, outdoor: 1 }, pace, "fastest"); // outdoor goes back to 0, so the route is found again
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(ui.get().route!.alts?.length, 1);
});

test("resume goes on to the stops not reached yet, in their order, and a round trip still ends at its start", async () => {
  const { route, ids } = setup();
  await route.tour(spot("a"), [spot("b"), spot("d"), spot("c")], true, true);
  assert.equal(ids(), "abcdcba");
  await route.resume(spot("n"), 1); // at b, the first stop
  assert.deepEqual(names(), ["d", "c", "a"]);
  assert.equal(ids(), "ncdcba");
  await route.resume(spot("n"), 5); // past them all: on to the last
  assert.deepEqual(names(), ["a"]);
});

test("avoid ahead on a way there and back avoids only the stretch ahead", async () => {
  const { route, walker, ids } = setup();
  await route.tour(spot("a"), [spot("d")], true, true);
  assert.equal(ids(), "abcdcba");
  await route.avoidAhead(walker(55)); // just past b: b to c is blocked, not c to d nor a to b
  assert.equal(ids(), "bncdcnba");
  assert.ok(!ui.get().route!.stuck);
});
