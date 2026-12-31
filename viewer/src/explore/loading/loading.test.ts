import assert from "node:assert/strict";
import { test } from "node:test";
import type { Built, BuiltFloor } from "../../campus/scene";
import type { Door } from "../doors";
import { paced } from "../../paced.ts";
import type { Opened } from "../indoor/floor";
import type { Well } from "../stairs/wells";
import { ahead, flights } from "./ahead.ts";
import { around } from "./around.ts";

const door = (x: number, floor: string, to?: string, kind?: string) => ({ floor, to, at: { x, z: 0 }, ...kind && { way: { kind } } }) as Door;
const stair = (x: number, from: string, to: string, rise = 4) => ({ prop: { kind: "stair", x, z: 0, rot: 0, w: 3, d: 6 }, from, to, rise }) as unknown as Well;
const never = () => false, at = { x: 0, z: 0 };

test("the nearest floors behind doors and stairs come first, stairs take no link's place, and one kept already is let go of later", () => {
  const doors = [door(50, "A/1", "B/1"), door(20, "A/1", "C/1"), door(5, "A/1"), door(1, "X/1", "Y/1"), door(70, "A/1", "D/1")];
  const floor = { id: "A/1", stairs: { up: [stair(10, "A/1", "A/2")], down: [stair(100, "A/0", "A/1")] } };
  assert.deepEqual(ahead(floor, doors, at, never), ["A/2", "C/1", "B/1"]);
  assert.deepEqual(ahead(floor, doors, at, (id) => id === "D/1"), ["A/2", "C/1", "B/1", "D/1"]);
  const many = Array.from({ length: 8 }, (_, i) => door(20 + i, "A/1", `L${i}/1`));
  assert.deepEqual(ahead(floor, many, at, never), ["A/2", "L0/1", "L1/1", "L2/1", "L3/1", "L4/1", "L5/1", "L6/1", "L7/1"], "every one behind a link");
  assert.deepEqual(ahead(null, doors, at, never), ["A/1"], "outdoors: only the doors that lead in");
});

test("floors are made ready through one open way after another, but not past a shut one", () => {
  const through = (kind: string) => [door(10, "A/1", "B/1", "open"), door(30, "B/1", "C/1", kind), door(30, "B/1", "A/1", "open"), door(40, "C/1", "D/1", "open"), door(75, "D/1", "E/1", "open")];
  const floor = { id: "A/1", stairs: { up: [], down: [] } };
  assert.deepEqual(ahead(floor, through("open"), at, never), ["B/1", "C/1", "D/1"], "the fifth is too far");
  assert.deepEqual(ahead(floor, through("shut"), at, never), ["B/1", "C/1"]);
});

test("only the nearest stair each way is looked into, and a floor drawn stays until one is well away", () => {
  const stairs = { up: [stair(30, "A/1", "A/3"), stair(4, "A/1", "A/2")], down: [stair(5, "A/0", "A/1", 3)] };
  assert.deepEqual([...flights(stairs, at, new Map())], [["A/2", 4], ["A/0", -3]]);
  const far = { x: 13.5, z: 0 };
  assert.equal(flights({ up: [stair(4, "A/1", "A/2")], down: [] }, far, new Map()).size, 0);
  assert.equal(flights({ up: [stair(4, "A/1", "A/2")], down: [] }, far, new Map([["A/2", 4]])).size, 1);
});

/** Floors that open when told to. `joined`: whether an open way joins two of them. */
function rooms(joined = (_a: string, _b: string) => true) {
  const log: string[] = [], told = new Map<string, string[]>(), waiting = new Map<string, { done(): void; fail(e: Error): void }>();
  // paced.ts takes a turn first, and gives them out in the order asked: once ours came, so did those before it, however busy the machine
  const turn = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)), await paced(function* () {}(), {}, "test"); };
  const near = around({
    load: async () => [{ join: (a: Opened, b: Opened) => ({ count: +joined(a.f.id, b.f.id), dispose() {} }) }] as never,
    open: (_b: Built, f: BuiltFloor) => new Promise<Opened>((done, fail) => {
      log.push("build " + f.id);
      waiting.set(f.id, { fail, done: () => done({ f, show: (on: boolean) => log.push(`${on ? "show" : "hide"} ${f.id}`), among: (ids: Set<string>) => told.set(f.id, [...ids].sort()), dispose: () => log.push("drop " + f.id) } as unknown as Opened) });
    }),
  }, function* () {}, () => 0, () => {}, () => {});
  const want = (...ids: string[]) => near.want(ids.map((id) => ({ b: { id: id.split("/")[0] } as Built, f: { id } as BuiltFloor })));
  return { near, log, told, want, turn, done: async (id: string) => { waiting.get(id)!.done(); await turn(); }, fail: async (id: string) => { waiting.get(id)!.fail(new Error("offline")); await turn(); } };
}

test("floors are built one at a time, nearest first, and one no longer wanted is dropped", async () => {
  const { near, log, want, turn, done } = rooms();
  want("B/1", "C/1");
  await turn();
  assert.deepEqual(log, ["build B/1"]);
  want("C/1");
  await done("B/1");
  assert.deepEqual(log, ["build B/1", "hide B/1", "drop B/1", "build C/1"]);
  await done("C/1");
  assert.ok(near.built("C/1") && !near.has("B/1"));
  near.dispose();
  assert.equal(log.at(-1), "drop C/1");
});

test("a floor that failed is not tried again until its door is left, and one taken to be walked is not dropped", async (t) => {
  t.mock.method(console, "error", () => {});
  const { near, log, want, turn, done, fail } = rooms();
  want("B/1");
  await turn();
  await fail("B/1");
  want("B/1");
  await turn();
  assert.deepEqual(log, ["build B/1"]);
  want();
  want("B/1");
  await turn();
  assert.deepEqual(log, ["build B/1", "build B/1"]);
  const taken = near.take({ id: "B" } as Built, { id: "B/1" } as BuiltFloor);
  want();
  await done("B/1");
  assert.ok(taken.opened && taken.pace.hurry && !log.includes("drop B/1"));
});

test("a floor two open ways off is drawn too, and one no way leads to is not", async () => {
  const pairs = ["A/1 B/1", "B/1 C/1"], { near, log, told, want, turn, done } = rooms((a, b) => pairs.includes([a, b].sort().join(" ")));
  const walked = { f: { id: "A/1" }, show() {}, among: (ids: Set<string>) => told.set("A/1", [...ids].sort()), dispose() {} } as unknown as Opened;
  near.walk(walked);
  want("C/1", "B/1", "D/1");
  await turn();
  await done("C/1");
  assert.equal(near.drawn.length, 0, "nothing between them yet");
  await done("B/1");
  await done("D/1");
  assert.deepEqual(near.drawn.map((o) => o.f.id).sort(), ["B/1", "C/1"]);
  near.climbs(new Map([["D/1", 0]])); // a stair to it is near
  for (const id of ["A/1", "B/1"]) assert.deepEqual(told.get(id), ["A/1", "B/1", "C/1", "D/1"], "the hall gives way to each floor drawn");
  near.climbs(new Map());
  assert.equal(log.filter((l) => l.endsWith("D/1")).at(-1), "hide D/1");
  want("C/1");
  assert.equal(near.drawn.length, 0, "the way to C/1 went through B/1");
});

test("a floor asked for again while it opens is built once, and anew once that failed", async () => {
  const { near, log, turn, done, fail } = rooms(), b = { id: "B" } as Built, f = { id: "B/1" } as BuiltFloor;
  const first = near.take(b, f);
  await turn();
  await fail("B/1");
  const second = near.take(b, f);
  assert.notEqual(second, first);
  near.take({ id: "C" } as Built, { id: "C/1" } as BuiltFloor);
  assert.equal(near.take(b, f), second);
  await turn();
  await done("B/1");
  assert.deepEqual(log.filter((l) => l.endsWith("B/1")), ["build B/1", "build B/1", "hide B/1"]);
});

test("a floor asked for again while it is on its way is built once, and stays when the first asker lets go", async () => {
  const { near, log, want, turn, done } = rooms(), b = { id: "B" } as Built, f = { id: "B/1" } as BuiltFloor;
  const first = near.take(b, f), second = near.take(b, f);
  want("B/1");
  await turn();
  await done("B/1");
  assert.deepEqual(log, ["build B/1", "hide B/1"]);
  near.put(first);
  near.walk(second.opened!);
  want();
  await turn();
  assert.ok(!log.includes("drop B/1"));
});
