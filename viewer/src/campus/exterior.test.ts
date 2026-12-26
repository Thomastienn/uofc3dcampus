import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import * as THREE from "three";
import "../dev/nodeImports.ts";

const { campusExteriors } = await import("./exterior.ts");
const { packShapes } = await import("./exteriors/plain.ts");
const { loadBuildings } = await import("./load.ts");
type Stage = Parameters<typeof campusExteriors>[0];

/** A flat roof 10 m up, 2 m wide, round the model's origin. */
const pos = Buffer.from(Float32Array.of(-1, 10, 1, 1, 10, 1, 0, 10, -1).buffer);
const GLTF = JSON.stringify({
  asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], materials: [{ name: "roof" }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
  accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [-1, 10, -1], max: [1, 10, 1] }],
  bufferViews: [{ buffer: 0, byteLength: pos.length }], buffers: [{ byteLength: pos.length, uri: `data:application/octet-stream;base64,${pos.toString("base64")}` }],
});

const MANIFEST = JSON.stringify({ models: ["AB", "CD"].map((code, i) => ({ code, url: `/models/${code}/${code}.glb`, centroidLatLon: [51.078 + i * 0.001, -114.13] })), tiers: ["AB", "CD"].map((c) => `/models/${c}/${c}_lo.glb`) });

test("a building keeps its model on the map until every other tier is in", async (t) => {
  THREE.DefaultLoadingManager.setURLModifier((u) => (u.startsWith("/") ? `http://localhost${u}` : u)); // node's fetch takes whole URLs only
  await loadBuildings({} as never, {} as never, {} as never, [], {}, () => {}, () => {}); // models wait for the buildings
  const net = globalThis.fetch;
  let arrive!: () => void;
  const wait = new Promise<void>((done) => (arrive = done));
  t.mock.method(globalThis, "fetch", async (r: string | Request) => {
    const url = typeof r === "string" ? r : r.url;
    if (url.startsWith("data:")) return net(r);
    if (url === "/models.json") return new Response(MANIFEST);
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

test("very low draws the plain city and asks for no .glb until the textures come on", async (t) => {
  const { counts, bytes } = packShapes(["AB", "CD"].flatMap(() => [{ pos: [-50, 500, 50, 50, 500, 50, 0, 500, -50], tris: [0, 1, 2] }, { pos: [], tris: [] }])); // the same roof, in STEPs
  const json = Buffer.from(JSON.stringify({ codes: ["AB", "CD"].map((c, i) => [c, ...counts[2 * i], ...counts[2 * i + 1]]) })), len = Buffer.alloc(4), asked: string[] = [];
  len.writeUInt32LE(json.length);
  const net = globalThis.fetch;
  t.mock.method(globalThis, "fetch", async (r: string | Request) => {
    const url = typeof r === "string" ? r : r.url;
    if (url.startsWith("data:")) return net(r);
    asked.push(url);
    return url === "/models.json" ? new Response(MANIFEST) : url === "/bin/plain.bin" ? new Response(gzipSync(Buffer.concat([len, json, bytes]))) : new Response(GLTF);
  });
  let textures = false, change!: (l: string, progress: () => void) => Promise<unknown>;
  const st = { scene: new THREE.Scene(), baseY: () => 0, level: () => "low", onLevel: (f: typeof change) => (change = f), setExterior() {} } as unknown as Stage;
  const ext = campusExteriors(st, () => textures, () => {});
  const roof = () => ext.reach(new THREE.Ray(new THREE.Vector3(0, 50, 0), new THREE.Vector3(0, -1, 0)), 100);
  await ext.load(Promise.resolve(), new Promise(() => {})); // it does not wait for the loading screen
  assert.equal(roof(), 40);
  assert.deepEqual(asked.filter((u) => /\.(glb|bin)$/.test(u)), ["/bin/plain.bin"]);
  textures = true;
  await change("low", () => {});
  assert.equal(roof(), 40);
  assert.equal(asked.filter((u) => u.endsWith("_lo.glb")).length, 2);
  assert.equal(st.scene.children.length, 1, "the plain city is gone");
});
