import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import "../dev/nodeImports.ts";

const { campusExteriors } = await import("./exterior.ts");
const { packShapes, unpackShapes } = await import("./exteriors/shapes.ts");
const { loadBuildings } = await import("./load.ts");
const { PRESETS } = await import("../quality.ts");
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

/** The files the worker (first/unpack.ts) was asked for. Its plain city has the same roof on both, 2 m lower. */
const unpacked: string[] = [];
globalThis.Worker = class {
  onmessage!: (e: { data: object }) => void;
  terminate() {}
  postMessage([file]: string[]) {
    unpacked.push(file);
    const { counts, bytes } = packShapes(["AB", "CD"].flatMap(() => [{ pos: [-50, 400, 50, 50, 400, 50, 0, 400, -50], tris: [0, 1, 2] }, { pos: [], tris: [] }]));
    const [walls, feet] = unpackShapes(counts, bytes);
    setTimeout(() => this.onmessage({ data: { file, got: { codes: ["AB", "CD"], walls, feet } } }));
  }
} as never;

test("a building shows plain until every model is in, and keeps the one it has until every other tier is", async (t) => {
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
  const st = { scene: new THREE.Scene(), baseY: () => 0, graphics: () => PRESETS.high, level: () => level, onLevel: (f: typeof change) => (change = f), setExterior() {}, warm() {} } as unknown as Stage;
  const ext = campusExteriors(st, () => true, () => {});
  const down = new THREE.Ray(new THREE.Vector3(0, 50, 0), new THREE.Vector3(0, -1, 0)), roof = () => Math.round(ext.reach(down, 100));
  assert.equal(ext.visible("AB"), false);
  let lift!: () => void;
  const { plain, whole } = ext.load(Promise.resolve(), new Promise<void>((done) => (lift = done)));
  await plain;
  assert.ok(ext.visible("AB"));
  assert.equal(roof(), 42, "the plain city is on the map, before any model is asked for");
  lift();
  await whole;
  assert.equal(roof(), 40);
  assert.equal(st.scene.children.length, 1, "the plain city is gone");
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

test("very low draws the plain city and asks for no .glb until more is picked, though the detail stays low", async (t) => {
  const net = globalThis.fetch, asked: string[] = [];
  unpacked.length = 0;
  t.mock.method(globalThis, "fetch", async (r: string | Request) => {
    const url = typeof r === "string" ? r : r.url;
    if (url.startsWith("data:")) return net(r);
    asked.push(url);
    return url === "/models.json" ? new Response(MANIFEST) : new Response(GLTF);
  });
  let g = PRESETS.verylow, change!: (l: string, progress: () => void) => Promise<unknown>;
  const st = { scene: new THREE.Scene(), baseY: () => 0, graphics: () => g, level: () => g.detail, onLevel: (f: typeof change) => (change = f), setExterior() {}, warm() {} } as unknown as Stage;
  const ext = campusExteriors(st, () => false, () => {}); // the textures switch does not count: main.ts only changes the look
  const roof = () => Math.round(ext.reach(new THREE.Ray(new THREE.Vector3(0, 50, 0), new THREE.Vector3(0, -1, 0)), 100));
  const glbs = () => asked.filter((u) => u.endsWith("_lo.glb")).length;
  await ext.load(Promise.resolve(), Promise.resolve()).whole;
  assert.deepEqual([roof(), glbs(), unpacked], [42, 0, ["plain"]]);
  g = { ...PRESETS.verylow, textures: true };
  await change("low", () => {});
  assert.deepEqual([roof(), glbs(), st.scene.children.length], [40, 2, 1]);
  g = PRESETS.verylow;
  await change("low", () => {});
  assert.deepEqual([roof(), glbs(), st.scene.children.length, unpacked.length], [42, 2, 1, 2], "back to the plain city, which is asked for again");
});
