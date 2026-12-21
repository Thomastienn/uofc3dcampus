import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { campusScene, type Built } from "../campus/scene.ts";
import "../dev/nodeImports.ts";

const { propMeshes } = await import("./propMeshes.ts");
const { loadBuildings } = await import("../campus/load.ts");
type Args = Parameters<typeof propMeshes>;

test("furniture and stairs that failed to load are asked for again", async (t) => {
  t.mock.method(console, "error", () => {});
  THREE.DefaultLoadingManager.setURLModifier((u) => `http://localhost${u}`); // node's fetch takes whole URLs only
  await loadBuildings({} as never, {} as never, {} as never, [], {}, () => {}, () => {}); // models wait for the buildings
  let props = false, glbs = false;
  t.mock.method(globalThis, "fetch", async (url: string | Request) => {
    const list = url === "/props.json";
    if (list ? !props : !glbs) throw new TypeError("Failed to fetch");
    return new Response(JSON.stringify(list ? { "AB/1": [{ kind: "stair", x: 0, z: 0, rot: 0 }, { kind: "item", model: "paint", x: 0, z: 0, rot: 0 }] } : { asset: { version: "2.0" }, scenes: [{}], scene: 0 }));
  });
  const campus = campusScene(() => 0), scene = new THREE.Group(), indoor = new THREE.Group();
  campus.add({ id: "AB", base: 0, floors: [{ id: "AB/1", y: 0, group: new THREE.Group() }] } as unknown as Built);
  const { ensure, stairs } = propMeshes({ scene, camera: new THREE.PerspectiveCamera(), redraw() {}, part: () => indoor, invalidateAO() {} } as unknown as Args[0], campus, () => false);
  await ensure();
  await assert.rejects(stairs());
  props = true; // the list comes, the models do not
  assert.equal((await stairs())("AB/1").length, 1);
  await ensure();
  assert.equal(scene.children.length + indoor.children.length, 0);
  glbs = true;
  await ensure();
  assert.ok(scene.children.length > 0, "stairs stay with Indoor furniture off");
  assert.equal(indoor.children.length, 1);
});
