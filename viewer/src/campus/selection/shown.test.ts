import assert from "node:assert/strict";
import { mock, test } from "node:test";
import * as THREE from "three";
import "../../dev/nodeImports.ts";
import { campusScene, type Built } from "../scene.ts";

mock.timers.enable({ apis: ["setInterval"] });
const { shownBuildings } = await import("./shown.ts");
const settle = () => new Promise((r) => setTimeout(r));

test("an opened building's floors are fetched, tried again after a failure, and freed once its model covers them", async (t) => {
  t.mock.method(console, "error", () => {});
  let down = true;
  const calls: string[] = [], campus = campusScene(() => 0);
  campus.add({
    id: "AB", base: 0, floors: [], group: new THREE.Group(),
    fill: async () => { calls.push("fill"); if (down) throw new TypeError("Failed to fetch"); }, unload: () => calls.push("unload"),
  } as unknown as Built);
  let model = true;
  const exteriors = { visible: () => model, show: (on: (code: string) => boolean) => { const was = model; model = on("AB"); return model !== was; } };
  const b = shownBuildings({ renderer: { shadowMap: {} }, redraw() {} } as never, campus, {
    exteriors, props: { ensure() {}, restack() {} }, cam: { mode: "map" }, walker: () => ({ walls() {}, near: new Set() }), dev: false,
  } as unknown as Parameters<typeof shownBuildings>[2]);
  b.modelsDone();
  b.showExteriors();
  assert.deepEqual(calls, [], "its model hides its floors");

  campus.select("AB");
  b.showExteriors();
  await settle();
  assert.ok(model && !b.filled("AB"), "it keeps its model while its floors are not in");
  down = false;
  b.showExteriors();
  await settle();
  assert.ok(!model && b.filled("AB"));

  campus.select(null);
  b.showExteriors();
  assert.ok(model && !b.filled("AB"));
  campus.select("AB");
  b.showExteriors();
  await settle();
  assert.deepEqual(calls, ["fill", "fill", "unload", "fill"]);
});
