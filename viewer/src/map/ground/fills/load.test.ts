import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import * as THREE from "three";
import "../../../dev/nodeImports.ts";
import type { File, Fills } from "../../../first/unpack.ts";
import type { Stage } from "../../../stage.ts";

// the code of the scenery and of the signs' writing, which the test answers for
const code: Record<string, string> = { "../dressing": "loadScenery", "../stopSigns": "stopSigns" };
registerHooks({ resolve: (spec, at, next) => (code[spec] ? { url: `data:text/javascript,export const ${code[spec]} = (...a) => globalThis.${code[spec]}(...a)`, shortCircuit: true } : next(spec, at)) });

/** What the worker (first/unpack.ts) was asked for: each file is one triangle. */
const unpacked: File[] = [];
const got = (): Fills => ({ grid: 1, upright: true, squares: [{ x: 0, y: 0, z: 0, pos: new Int16Array(9), col: new Uint8Array(9), index: Uint16Array.of(0, 1, 2), ball: [0, 0, 0, 1] }] });
globalThis.Worker = class {
  onmessage!: (e: object) => void;
  terminate() {}
  postMessage([file]: File[]) { unpacked.push(file), setTimeout(() => this.onmessage({ data: { file, got: got() } })); }
} as never;
const { loadMap } = await import("./load.ts");
const soon = () => new Promise((r) => setTimeout(r, 5));

test("the campus's ground first, the rest after it, and the stops in plain colours while there is no scenery, their signs written on at every level", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string) => new Response(url === "/marks.json" ? JSON.stringify({ stops: [{ ref: "6810" }] }) : null, { status: url === "/marks.json" ? 200 : 404 }));
  const warned = t.mock.method(console, "warn", () => {}).mock, failed = t.mock.method(console, "error", () => {}).mock;
  const stops = new THREE.Group(), ground = new THREE.Group(), models = new THREE.Group(), writing = new THREE.Group();
  let scenery = false, change!: () => Promise<void>, rested!: () => void, asked = 0, answer!: (e?: Error) => void, taken: THREE.Object3D | undefined, stopsIn!: () => void;
  Object.assign(globalThis, {
    loadScenery: (_: Stage, over: THREE.Object3D, now: () => void) => ((taken = over), (stopsIn = now), asked++, new Promise<void>((ok, no) => (answer = (e) => (e ? no(e) : ok())))),
    stopSigns: (_: Stage, list: { ref: string }[], signs: THREE.Group) => { assert.equal(list[0].ref, "6810"), signs.add(writing); },
  });
  const st = { ground, part: () => stops, graphics: () => ({ scenery }), onLevel: (f: typeof change) => void (change = f), redraw() {}, renderer: { shadowMap: {} } } as unknown as Stage;
  const { near, all } = loadMap(st, new Promise<void>((done) => (rested = done))), [plain, signs] = stops.children;
  await near, await soon();
  assert.deepEqual([unpacked, ground.children.length], [["ground"], 2]);
  rested();
  await all;
  assert.deepEqual([unpacked.slice(1).sort(), ground.children.length, plain.children.length], [["ground_far", "mouths", "paint", "stops", "upright"], 5, 1]);
  assert.ok(signs.children.includes(writing));
  assert.deepEqual([asked, warned.callCount()], [0, 1], "walks.bin is not there, which takes nothing else away");

  const shown = () => [plain.visible, stops.children.includes(models) && models.visible, signs.visible];
  scenery = true;
  let done = change();
  await soon();
  assert.deepEqual([asked, shown()], [1, [true, false, true]], "until the models are in");
  assert.ok(taken?.children.length === 1 && ground.children.includes(taken), "High's kerbs hide the paths' ends over the asphalt");
  answer(new Error("offline"));
  await done;
  assert.deepEqual([failed.callCount(), shown()], [1, [true, false, true]]);
  done = change();
  await soon(), void change(); // another level while they load
  assert.deepEqual([asked, shown()], [2, [true, false, true]]);
  stops.add(models), stopsIn();
  assert.deepEqual(shown(), [false, true, true], "one for the other as they come in, with the trees still on their way");
  answer();
  await done;
  assert.deepEqual([asked, shown()], [2, [false, true, true]]);
  scenery = false;
  await change();
  assert.deepEqual(shown(), [true, false, true]);
  scenery = true;
  await change();
  assert.deepEqual([asked, shown()], [2, [false, true, true]], "fetched once");
});
