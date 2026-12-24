import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import "../dev/nodeImports.ts";

const { campusExteriors } = await import("./exterior.ts");
const { loadBuildings } = await import("./load.ts");
type Stage = Parameters<typeof campusExteriors>[0];

/** A flat roof 10 m up, 2 m wide, round the model's origin, and its floor. */
const pos = Buffer.from(Float32Array.of(-1, 10, 1, 1, 10, 1, 0, 10, -1, -1, 0, 1, 1, 0, 1, 0, 0, -1).buffer);
const GLTF = JSON.stringify({
  asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], materials: [{ name: "roof" }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
  accessors: [{ bufferView: 0, componentType: 5126, count: 6, type: "VEC3", min: [-1, 0, -1], max: [1, 10, 1] }],
  bufferViews: [{ buffer: 0, byteLength: pos.length }], buffers: [{ byteLength: pos.length, uri: `data:application/octet-stream;base64,${pos.toString("base64")}` }],
});

test("a building keeps its model on the map until every other tier is in", async (t) => {
  THREE.DefaultLoadingManager.setURLModifier((u) => (u.startsWith("/") ? `http://localhost${u}` : u)); // node's fetch takes whole URLs only
  await loadBuildings({} as never, {} as never, {} as never, [], {}, () => {}, () => {}); // models wait for the buildings
  const net = globalThis.fetch;
  let arrive!: () => void;
  const wait = new Promise<void>((done) => (arrive = done));
  t.mock.method(globalThis, "fetch", async (r: string | Request) => {
    const url = typeof r === "string" ? r : r.url;
    if (url.startsWith("data:")) return net(r);
    if (url === "/models.json") return new Response(JSON.stringify({ models: ["AB", "CD"].map((code, i) => ({ code, url: `/models/${code}/${code}.glb`, centroidLatLon: [51.078 + i * 0.001, -114.13] })), tiers: ["AB", "CD"].map((c) => `/models/${c}/${c}_lo.glb`) }));
    if (url.endsWith("CD_lo.glb")) await wait;
    return new Response(GLTF);
  });
  let level = "high", change!: (l: string, progress: () => void) => Promise<unknown>;
  const st = { scene: new THREE.Scene(), baseY: () => 0, level: () => level, onLevel: (f: typeof change) => (change = f), setExterior() {} } as unknown as Stage;
  const ext = campusExteriors(st, () => true, () => {});
  const down = new THREE.Ray(new THREE.Vector3(0, 50, 0), new THREE.Vector3(0, -1, 0)), roof = () => ext.reach(down, 100);
  assert.equal(ext.visible("AB"), false);
  await ext.load(Promise.resolve(), Promise.resolve());
  assert.equal(roof(), 40);
  assert.ok(ext.show((code) => (code === "AB" ? "cut" : "whole")));
  assert.ok(ext.cut("AB") && !ext.visible("AB"), "cut open, it hides no floors");
  assert.equal(ext.pick(down, 100), undefined, "a tap on the roof cut away reaches the floors");
  assert.equal(ext.pick(down, 100, (p) => p.y < 11), "AB", "what stands of it takes the tap");
  ext.show(() => "whole");
  assert.equal(ext.pick(down, 100), "AB");
  const heights: number[] = [];
  for (const k of [0, 0.5]) ext.raise(["AB"], k), heights.push(roof());
  assert.deepEqual(heights, [50, 45], "it rises from wholly under the ground");
  ext.raise(["AB"], 1);
  assert.equal(roof(), 40, "to where it stood");
  level = "low";
  const swapped = change("low", () => {});
  for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r));
  assert.equal(roof(), 40, "AB's other tier is here, CD's is not");
  assert.ok(ext.visible("AB"));
  arrive();
  await swapped;
  assert.equal(roof(), 40);
  assert.equal(st.scene.children.length, 1, "the old tier is gone");
});
