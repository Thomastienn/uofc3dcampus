import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { latLonToWorld, materialKey, modelPosition, parseMeta, tierUrl } from "./model.ts";

const AB = { building: "AB", centroid_latlon: [51.0754985, -114.1301478], height_m: 26.2, triangles: 3152, bytes: 35420, osm: "way/4970205" };

test("latLonToWorld matches scripts/build_layout.py to_world", () => {
  const [x, z] = latLonToWorld(51.0754985, -114.1301478);
  assert.ok(Math.abs(x - -10.325252601933588) < 1e-6 && Math.abs(z - 278.15449320411744) < 1e-6, `${x}, ${z}`);
  const [, zn] = latLonToWorld(51.0764985, -114.1301478);
  assert.ok(zn < z, "north is -z");
});

test("parseMeta maps meta.json to a manifest entry", () => {
  assert.deepEqual(parseMeta("AB", { ...AB, name: "Administration" }), {
    code: "AB", url: "/models/AB/AB.glb", centroidLatLon: [51.0754985, -114.1301478],
    heightM: 26.2, triangles: 3152, bytes: 35420, approx: false, name: "Administration",
  });
  assert.equal(parseMeta("AB", { ...AB, osm: null }).approx, true, "no OSM footprint: approximate");
});

test("parseMeta rejects bad entries", () => {
  const bad: [string, object][] = [
    ["does not match directory", { ...AB, building: "AD" }],
    ["centroid_latlon", { ...AB, centroid_latlon: [51.07] }],
    ["is not [lat, lon]", { ...AB, centroid_latlon: [-114.13, 51.07] }],
    ["km from campus", { ...AB, centroid_latlon: [49.28, -123.12] }],
    ["height_m", { ...AB, height_m: "26" }],
    ["triangles", { ...AB, triangles: 0 }],
    ["bytes", { ...AB, bytes: 1.5 }],
    ["osm", { ...AB, osm: 42 }],
    ["tiers are md and lo", { ...AB, lods: { xl: { file: "AB_xl.glb" } } }],
    ["lods.lo.file", { ...AB, lods: { lo: { file: "../AB.glb" } } }],
  ];
  for (const [why, meta] of bad) assert.throws(() => parseMeta("AB", meta), (e: Error) => e.message.startsWith("models/AB/meta.json") && e.message.includes(why), why);
  assert.throws(() => parseMeta("AB", null), /not an object/);
});

test("model frame lands on the map: +x east, +y up, -z north from the centroid", () => {
  const m = parseMeta("AB", AB);
  const [x, y, z] = modelPosition(m);
  // Blender (east 10, north 20, up 5) exports to glTF (10, 5, -20); placing is a translation
  const world = new Vector3(10, 5, -20).add(new Vector3(x, y, z));
  const [ex, ez] = latLonToWorld(51.0754985 + 20 / 111195.08, -114.1301478 + 10 / (111195.08 * Math.cos((51.078 * Math.PI) / 180)));
  assert.ok(Math.abs(world.x - ex) < 0.01 && Math.abs(world.z - ez) < 0.01 && world.y === 5, `${world.toArray()} vs ${ex}, ${ez}`);
});

test("LOD tiers: meta.json lods become URLs; each graphics level takes its tier, hi when one is missing", () => {
  const m = parseMeta("AB", { ...AB, lods: { md: { file: "AB_md.glb", triangles: 9 }, lo: { file: "AB_lo.glb" } } });
  assert.deepEqual(m.lods, { md: "/models/AB/AB_md.glb", lo: "/models/AB/AB_lo.glb" });
  assert.deepEqual(["high", "medium", "low"].map((l) => tierUrl(m, l as "high")), [m.url, m.lods!.md, m.lods!.lo]);
  const old = parseMeta("AB", AB);
  assert.equal(old.lods, undefined);
  assert.equal(tierUrl(old, "low"), old.url);
  assert.equal(tierUrl({ ...m, lods: { md: m.lods!.md } }, "low"), m.url);
});

test("materialKey: the same material in two files shares a key, other factors or textures do not", () => {
  const tex = (n: number) => Array.from({ length: n }, (_, i) => ({ sampler: 0, extensions: { EXT_texture_webp: { source: i } } }));
  const samplers = [{ wrapS: 10497 }];
  const concrete = (t: number, rough = 0.85) => ({ name: "cf_concrete_grey", pbrMetallicRoughness: { roughnessFactor: rough, baseColorTexture: { index: t } }, normalTexture: { index: t + 1 } });
  // ENG lists concrete's images first, ENC after its brick
  const eng = { materials: [concrete(0)], textures: tex(2), samplers }, engImages = ["s/concrete_grey.webp", "s/concrete_n.webp"];
  const enc = { materials: [{ name: "cf_brick_brown" }, concrete(2)], textures: tex(4), samplers };
  const encImages = ["s/brick_brown.webp", "s/brick_n.webp", "s/concrete_grey.webp", "s/concrete_n.webp"];
  assert.equal(materialKey(eng, engImages, 0), materialKey(enc, encImages, 1));
  assert.notEqual(materialKey(eng, engImages, 0), materialKey({ ...eng, materials: [concrete(0, 0.5)] }, engImages, 0), "other factor");
  assert.notEqual(materialKey(eng, engImages, 0), materialKey(eng, ["s/panel.webp", "s/concrete_n.webp"], 0), "other image");
  assert.notEqual(materialKey(eng, engImages, 0), materialKey({ ...eng, samplers: [{ wrapS: 33071 }] }, engImages, 0), "other sampler");
});
