import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import type { Built, CampusScene } from "../../campus/scene.ts";
import type { RoomRef } from "../../ui/store.ts";
import { floorWatch } from "./floorWatch.ts";
import { fakeFix, forget, located, position, reckoned, watching } from "./gps.ts";

// A 60 m square building X at (x0, 0): a west door on F01, a corridor through the middle to an elevator serving F01 to F03
const LEVELS = ["F01", "F02", "F03"];
function building(id: string, x0: number) {
  const nodes: NavNode[] = [], edges: NavEdge[] = [];
  LEVELS.forEach((l, i) => {
    const f = `${id}/${l}`, at = (n: string, x: number, kind: NavNode["kind"]) => nodes.push({ id: `${f}/${n}`, floorId: f, point: [x0 + x, 30], kind });
    at("w", 0, i ? "corridor" : "exit"), at("mid", 15, "corridor"), at("lift", 30, "elevator");
    const walk = (a: string, b: string) => edges.push({ from: `${f}/${a}`, to: `${f}/${b}`, kind: "walk", meters: 15, accessible: true });
    walk("w", "mid"), walk("mid", "lift");
    if (i) edges.push({ from: `${id}/${LEVELS[i - 1]}/lift`, to: `${f}/lift`, kind: "elevator", meters: 0, accessible: true, rise: 4 });
  });
  const floors = LEVELS.map((level, i) => ({ id: `${id}/${level}`, level, order: i + 1, y: i * 4 }));
  return { graph: { nodes, edges } as NavGraph, built: { id, entry: { center: [x0 + 30, 30], size: [60, 60] }, floors } as unknown as Built };
}

/** A watch on buildings of its own (navGraph keeps a graph for good). `down`: graphs whose download fails; `hold`: one that waits. */
function setup(ids: string[], down = new Set<string>(), hold = new Map<string, Promise<void>>()) {
  reckoned(null);
  const all = ids.map((id, i) => building(id, i * 1000)), asked: string[] = [];
  globalThis.fetch = (async (url: string) => {
    if (url === "/osm.json") return { json: async () => ({ buildings: {} }) };
    const id = url.match(/graph\/(.*)\.json/)![1];
    asked.push(id);
    await hold.get(id);
    if (down.has(id)) throw new TypeError("Failed to fetch");
    return { json: async () => all[ids.indexOf(id)].graph };
  }) as unknown as typeof fetch;
  const floor = (f: string) => all.flatMap((b) => b.built.floors).find((x) => x.id === f);
  const campus = {
    buildings: () => all.map((b) => b.built), floor, y: () => 0,
    buildingOf: (f: string) => all.find((b) => b.built.id === f.split("/")[0])?.built,
    // a "room" here is named by its x in the building
    resolve: (r: RoomRef) => [campus.buildingOf(r.f), floor(r.f), [r.room, campus.buildingOf(r.f)!.entry.center[0] - 30 + Number(r.room), 30, ""]],
  } as unknown as CampusScene;
  const watch = floorWatch(campus, { select() {}, showFloor() {}, setLevel() {} });
  watch.setCampus([-500, -500, 5000, 500]);
  const room = (f: string, x: number) => ({ b: f.split("/")[0], f, room: `${x}` }) as RoomRef;
  return { watch, room, asked };
}
const settled = () => new Promise((r) => setImmediate(r));
const floorOf = (w: ReturnType<typeof floorWatch>) => { const s = w.state(); return s.kind === "indoor" ? s.floor : s.kind; };

// first: no fix has come yet in this process, and only the first watch gets the motion events
test("an elevator ride from an \"I'm here\" changes the floor with no GPS fix at all", async () => {
  const on = new Map<string, (e: unknown) => void>();
  const g = globalThis as unknown as { DeviceMotionEvent?: unknown; addEventListener?: unknown };
  g.DeviceMotionEvent = class {};
  g.addEventListener = (t: string, f: (e: unknown) => void) => on.set(t, f);
  const { watch, room } = setup(["RIDE"]);
  await watch.here(room("RIDE/F01", 30));
  assert.equal(floorOf(watch), "RIDE/F01");
  let t = 0;
  const shake = (seconds: number, a: number) => {
    for (let i = 0; i < seconds * 60; i++) on.get("devicemotion")!({ timeStamp: (t += 1000 / 60), acceleration: { x: 0, y: 0, z: a }, accelerationIncludingGravity: { x: 0, y: 0, z: 9.80665 + a }, rotationRate: { alpha: 0, beta: 0, gamma: 0 } });
  };
  shake(4, 0), shake(2, 1), shake(2, 0), shake(2, -1), shake(3, 0); // up 8 m
  assert.equal(floorOf(watch), "RIDE/F03");
  assert.deepEqual([located()!.x, located()!.z], [30, 30], "the spot rode along");
});

test("three fixes over 10 s, each beyond twice its accuracy plus the spot's error, drop the reckoned spot; a near fix starts the count again", async (c) => {
  c.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const { watch, room } = setup(["FAR"]);
  await watch.here(room("FAR/F01", 15));
  const fix = (x: number, wait = 5000) => (c.mock.timers.tick(wait), fakeFix(x, 30, null, 20), !!located()!.reckoned);
  assert.ok(fix(59) && fix(59) && fix(20) && fix(59) && fix(59), "44 m off: over 2 x 20 + 2, but the near fix between them counts");
  assert.ok(!fix(59));
});

test("walked in by a door: reckoned from that door", async () => {
  const { watch } = setup(["DOOR"]);
  watch.start();
  fakeFix(-10, 30, null, 5);
  await settled();
  assert.ok(!located()!.reckoned);
  fakeFix(20, 30, null, 35);
  assert.deepEqual([floorOf(watch), located()!.reckoned, located()!.x, located()!.accuracy], ["DOOR/F01", true, 0, 5]);
});

test("location off forgets the floor and the spot, and follows no fix until it starts again", async () => {
  const { watch, room } = setup(["OFF"]);
  await watch.here(room("OFF/F02", 15));
  assert.equal(floorOf(watch), "OFF/F02");
  forget();
  watch.stop();
  assert.deepEqual([located(), position(), watching(), watch.state().kind], [null, null, false, "unknown"]);
  fakeFix(-10, 30, null, 5);
  await settled();
  fakeFix(20, 30, null, 35);
  assert.equal(watch.state().kind, "unknown");
  watch.start();
  fakeFix(-10, 30, null, 5);
  await settled();
  fakeFix(20, 30, null, 35);
  assert.equal(floorOf(watch), "OFF/F01");
});

test("a building whose graph did not download is asked for again later, not at every fix", async (c) => {
  c.mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.now() });
  const down = new Set(["DROP"]), { watch, asked } = setup(["DROP"], down);
  watch.start();
  const fix = async () => (fakeFix(-10, 30, null, 5), await settled());
  await fix(), await fix();
  assert.deepEqual(asked, ["DROP"]);
  down.clear();
  c.mock.timers.tick(10_000);
  await fix();
  assert.deepEqual(asked, ["DROP", "DROP"]);
  fakeFix(20, 30, null, 35);
  assert.equal(floorOf(watch), "DROP/F01", "its doors are known now");
});

test("a later \"I'm here\" wins over one still waiting for its building", async () => {
  let release = () => {};
  const { watch, room } = setup(["SLOW", "FAST"], new Set(), new Map([["SLOW", new Promise<void>((r) => (release = r))]]));
  const slow = watch.here(room("SLOW/F02", 15));
  await watch.here(room("FAST/F01", 15));
  release();
  await slow;
  assert.equal(floorOf(watch), "FAST/F01");
});
