import assert from "node:assert/strict";
import { mock, test } from "node:test";
import * as THREE from "three";
import "../../dev/nodeImports.ts";
import { campusScene, type Built } from "../scene.ts";

mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
const { selection } = await import("./select.ts");
const { floorPlans } = await import("../plan/plans.ts");
const { ui } = await import("../../ui/store.ts");

/** What select.ts calls of its neighbours, doing nothing. */
const idle = (more = {}): never => new Proxy(more, { get: (o, k) => (k in o ? o[k as keyof typeof o] : () => {}) }) as never;

const stage = idle({ renderer: { shadowMap: {} }, ground: new THREE.Group() }), campus = campusScene(() => 0);
const floors = [0, 1].map((i) => ({ id: `AB/${i}`, level: `${i}`, order: i, y: 4 * i, group: new THREE.Group(), rooms: [], raster: true }));
campus.add({ id: "AB", base: 0, floors } as unknown as Built);
campus.select("AB");
const { showFloor } = selection(stage, campus, { cam: idle(), framing: idle(), frame: idle(), tags: idle(), plans: floorPlans(stage), props: idle(), loop: idle(), graph: null, buildings: idle(), walker: idle, search: idle, pin: idle });

test("a floor plan that does not load ends its status and says so for a while", async (t) => {
  t.mock.method(console, "error", () => {});
  globalThis.fetch = async () => new Response("{}", { status: 404 });
  const shown = showFloor("AB/0");
  assert.equal(ui.get().loading, "Rendering floor 0…");
  await shown;
  assert.equal(ui.get().loading, "");
  assert.match(ui.get().error, /plan of floor 0 did not load/);
  mock.timers.tick(10_000);
  assert.equal(ui.get().error, "");
});

test("a plan that fails after another floor was picked leaves that floor's status alone", async () => {
  let fail!: (e: Error) => void;
  globalThis.fetch = (u) => (String(u).includes("/0.") ? new Promise((_, no) => (fail = no)) : new Promise(() => {}));
  const first = showFloor("AB/0");
  void showFloor("AB/1");
  fail(new TypeError("Failed to fetch"));
  await first;
  assert.equal(ui.get().loading, "Rendering floor 1…");
  assert.equal(ui.get().error, "");
});
