import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";
import { Group, PerspectiveCamera } from "three";
import type { NavGraph, NavNode } from "../../../schema/floorplan";
import type { CampusScene } from "../campus/scene.ts";
import type { Stage } from "../stage.ts";
import { ui, type PoiRef } from "../ui/store.ts";
import { minutes } from "./prefs.ts";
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
const { router } = await import("./route.ts"), { setWeather } = await import("../life/hooks.ts");

// Walkways: a straight one a - b - c - d, 50 m between, and a longer one round b - c by n; e and f lie past its ends. Past d a
// building with two stairs up to its floor F02, g - h and the farther k - l, both to i
const at = { a: [0, 0], b: [50, 0], c: [100, 0], d: [150, 0], n: [75, 40], e: [-90, 0], f: [250, 0], g: [160, 0], h: [160, 10], k: [160, 60], l: [160, 70], i: [160, 40] } as const;
const nodes = Object.entries(at).map(([id, [x, z]]): NavNode => ({ id, point: [x, z],
  ..."gk".includes(id) ? { floorId: "S/F01", kind: "stair" } : "hl".includes(id) ? { floorId: "S/F02", kind: "stair" } : id === "i" ? { floorId: "S/F02", kind: "corridor" } : { floorId: "outdoor", kind: "outdoor" } }));
const edges: NavGraph["edges"] = ["ab", "bc", "cd", "bn", "nc", "ea", "df", "dg", "gh", "hi", "dk", "kl", "li"].map((e) => {
  const [a, b] = e, [p, q] = [at[a as "a"], at[b as "a"]];
  return { from: a, to: b, kind: e === "gh" || e === "kl" ? "stair" : "walk", meters: Math.hypot(p[0] - q[0], p[1] - q[1]), accessible: true, ...(e === "bc" ? { way: 1 } : {}) };
});
const ways = { 1: { highway: "footway", informal: "yes" } }; // b - c costs more only where rough paths are avoided
const spot = (id: keyof typeof at): PoiRef => ({ kind: "food", name: id, sub: "", x: at[id][0], z: at[id][1] });

let down = false;
globalThis.fetch = (async () => {
  if (down) throw new TypeError("Failed to fetch");
  return { json: async () => ({ nodes, edges, ways }) };
}) as unknown as typeof fetch;

let before: { clear(): void } | null = null; // the app has one router: the last test's lets go of its ways
function setup() {
  before?.clear();
  let walk: NavNode[] | null = null;
  const st = { scene: new Group(), camera: new PerspectiveCamera(), labels: { domElement: el() }, y: () => 0, redraw() {} } as unknown as Stage;
  const campus = { ids: () => [], shown: new Set(), floor: (id: string) => (id === "outdoor" ? undefined : { id, level: id.slice(-2), order: +id.slice(-2) }), buildingOf: () => undefined, nodeY: () => 0 } as unknown as CampusScene;
  const route = router(st, campus, { startWalk: (n) => void (walk = n), endWalk: () => void (walk = null), select() {}, showFloor() {}, fill: async () => {}, look() {}, frame() {}, stairs: async () => () => [] });
  before = route;
  /** The walker s metres along, as avoidAhead gets it. */
  const walker = (s: number) => ({ nodes: walk!, track: track(walk!.map((n) => [n.point[0], 0, n.point[1]])), s });
  return { route, walker, ids: () => walk?.map((n) => n.id).join("") };
}
beforeEach(() => ui.set({ route: null }));
const names = () => ui.get().route!.stops.map((s) => (s as PoiRef).name);

test("a dropped download is asked for again by the next route", async () => {
  const { route, ids } = setup();
  down = true;
  route.ready(); // Directions opened
  await route.to(spot("a"), spot("d"));
  assert.equal(ids(), undefined);
  down = false;
  await route.to(spot("a"), spot("d"));
  assert.equal(ids(), "abcd");
});

test("a route asked for while it is made ready ahead is found, and again when the buildings came in meanwhile", async () => {
  const { route, ids } = setup();
  route.ready();
  await route.to(spot("a"), spot("d"));
  assert.equal(ids(), "abcd");
  route.reset();
  route.ready();
  route.reset();
  await route.to(spot("a"), spot("c"));
  assert.equal(ids(), "abc");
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

test("a route to one place knows the way Best takes there: on other preferences, round a building, not for several stops nor for Fastest on ice", async () => {
  const { route, ids } = setup(), { prefs, pace } = ui.get(), best = () => { const b = ui.get().route!.best; return b && [Math.round(b.meters), b.same]; };
  const found = () => new Promise((r) => setTimeout(r, 20));
  await route.to(spot("a"), spot("d"));
  assert.deepEqual([ids(), best()], ["abcd", [150, true]]);
  route.choose(1);
  assert.deepEqual([ids(), best()], ["abncd", [150, false]], "another way picked");
  route.setPrefs({ ...prefs, rough: Infinity }, pace);
  await found();
  assert.deepEqual([ids(), best()], ["abncd", [150, false]]);
  route.setPrefs(prefs, pace);
  await route.to(spot("a"), { ...spot("i"), floorId: "S/F02" });
  const straight = best();
  assert.equal(ids(), "abcdghi");
  await route.goRound(["g"]);
  assert.deepEqual([ids(), best()], ["abcdkli", [straight![0], false]]);
  await route.tour(spot("a"), [spot("b"), spot("d")], true, false);
  assert.equal(best(), null);
  route.clear(); // the earlier tests' routers hear of the weather too, and would find the route shown again
  setWeather({ feels: 0, falling: "", icy: true, cloud: 0, wind: 0, lasting: 0, depth: 0 } as unknown as Parameters<typeof setWeather>[0]);
  route.setPrefs(prefs, pace, "fastest");
  await route.to(spot("a"), spot("d"));
  assert.equal(best(), null);
  route.clear();
  setWeather(null);
  route.setPrefs(prefs, pace, "weather");
});

test("the other ways are gone while the way is walked and back after it, the one picked still picked", async () => {
  const { route } = setup(), walk = { playing: false, s: 0, max: 200, cum: [], speed: 1, view: "map" as const, here: { b: "", level: "" }, walked: 0, meters: 150, live: false };
  const offered = () => ui.get().route!.alts?.map((a) => a.i);
  await route.to(spot("a"), spot("d"));
  route.choose(1);
  assert.deepEqual(offered(), [0]);
  const picked = ui.get().route!.meters;
  ui.set({ walk, going: true });
  assert.deepEqual(offered(), [0], "nothing has moved yet");
  ui.set({ walk: { ...walk, playing: true, s: 5 } });
  assert.equal(offered(), undefined);
  ui.set({ walk: { ...walk, s: 0 } });
  assert.equal(offered(), undefined, "scrubbed back to the start, the walk still shows");
  ui.set({ walk, going: false });
  assert.deepEqual([offered(), ui.get().route!.meters], [[0], picked]);
  route.choose(0);
  assert.deepEqual(offered(), [1], "and it can be picked");
  const live = { ...walk, live: true };
  ui.set({ walk: { ...live, s: 30 } });
  ui.set({ walk: { ...live, s: 10 } });
  assert.equal(offered(), undefined, "by GPS alone, a fix that jumps back does not flash them");
  ui.set({ going: true });
  ui.set({ going: false });
  assert.deepEqual(offered(), [1], "left near the start, they are back");
  ui.set({ walk: null });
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

test("a route the user asks for starts with its plan; found again on the way its walk goes on, until there is no way", async () => {
  const { route, walker } = setup(), { prefs } = ui.get(), going = () => ui.get().going;
  ui.set({ going: true });
  await route.tour(spot("a"), [spot("d")], true, true);
  assert.equal(going(), false);
  ui.set({ going: true });
  await route.avoidAhead(walker(55)); // a round trip from its middle: the start is its last stop now
  assert.deepEqual([names(), going()], [["d", "a"], true]);
  await route.tour(spot("a"), [spot("b"), spot("d")], false, false);
  ui.set({ going: true });
  await route.tour(spot("a"), [spot("b"), spot("c"), spot("d")], false, false); // one more stop, before the same last one
  assert.deepEqual([names().at(-1), going()], ["d", false]);
  ui.set({ going: true, prefs: { ...prefs, outdoor: Infinity } });
  await route.resume(spot("n"), 1);
  ui.set({ prefs });
  assert.deepEqual([ui.get().route!.meters, going()], [undefined, false]);
});

test("avoid ahead on a way there and back avoids only the stretch ahead", async () => {
  const { route, walker, ids } = setup();
  await route.tour(spot("a"), [spot("d")], true, true);
  assert.equal(ids(), "abcdcba");
  await route.avoidAhead(walker(55)); // just past b: b to c is blocked, not c to d nor a to b
  assert.equal(ids(), "b~bncdcnba"); // b~: where they stand, 5 m past b
  assert.ok(!ui.get().route!.stuck);
});

test("avoid ahead goes back the way they came and round, from where they stand; a stop added keeps it, a new destination does not", async () => {
  const { route, walker, ids } = setup(), round = Math.hypot(25, 40);
  await route.to(spot("a"), spot("d"));
  await route.avoidAhead(walker(95)); // c is 5 m ahead, b 45 m behind
  assert.equal(ids(), "b~bncd");
  assert.equal(Math.round(ui.get().route!.meters!), Math.round(45 + 2 * round + 50));
  assert.ok(!ui.get().route!.stuck);
  await route.tour(spot("a"), [spot("e"), spot("d")], true, false);
  assert.equal(ids(), "aeabncd");
  await route.to(spot("a"), spot("c"));
  assert.equal(ids(), "abc");
});

test("avoid ahead part way up a flight starts again from the foot of the stairs", async () => {
  const { route, walker, ids } = setup();
  await route.to(spot("a"), { ...spot("i"), floorId: "S/F02" });
  assert.equal(ids(), "abcdghi");
  await route.avoidAhead(walker(165)); // half way from g to h
  assert.equal(ids(), "gdkli");
  assert.ok(!ui.get().route!.stuck);
});

test("a stop on the way: the least detour comes first, and what it is said to add is the difference between the two routes shown", async () => {
  const { route } = setup(), far = (id: string, x: number, z: number): PoiRef => ({ kind: "cafe", name: id, sub: "", x, z });
  const said = () => minutes(ui.get().route!.meters!, "normal", ui.get().route!.seconds);
  // nearest a: behind it (e, 90 m back); nearest d: past it (f, 100 m on); n is on the longer way between them
  const cafes = [far("e", -90, 0), far("f", 250, 0), far("n", 75, 40)];
  for (const [stops, loop] of [[["d"], false], [["d"], true], [["c", "d"], false]] as [("c" | "d")[], boolean][]) {
    await route.tour(spot("a"), stops.map(spot), true, loop);
    const before = said(), { minutes: was, found } = await route.detours(spot("a"), stops.map(spot), loop, cafes, { n: 3 });
    assert.equal(was, before);
    assert.equal(found[0].place.name, "n");
    assert.equal(found.length, 3);
    for (const x of found) {
      await route.tour(spot("a"), x.stops, true, loop);
      assert.equal(said(), x.minutes, `${x.place.name} on ${stops}${loop ? " and back" : ""}`);
      assert.ok(x.minutes - before >= found[0].minutes - before);
      if (!loop) assert.equal(names().at(-1), "d", "the destination stays last");
    }
  }
  const { found } = await route.detours(spot("a"), [spot("d")], false, [spot("d"), ...cafes], { n: 3, fits: (p) => p.name !== "n" });
  assert.deepEqual(found.map((x) => x.place.name), ["e", "f"], "not one that will not do, nor the destination itself");
});
