// The CampusFinder app's hand-made building models in this city's light: placed, merged per material, and a mask that says
// which measured buildings they replace. Files: data/app_models, data/app_models.json, data/app_terrain.json, data/app_roof_lean.png (links to the app's data).
import * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { from, json } from "./load.js";
import { MODEL, MODEL_VERT } from "./model.glsl.js";
import { toCity } from "./orbit.js";
import { release } from "./treekit.js";

const RAD = Math.PI / 180, EARTH = 6371008.8, LAT = 51.078, LON = -114.13; // the app's map projection
const CENTRE = [30, 20]; // app metres: middle of the test block
const HALF = 1000, CELL = 0.5, N = (2 * HALF) / CELL; // mask of the ground the models stand on
const LEAN_RECT = [-850, -870, 1500, 1720]; // app x, z, width, height of app_roof_lean.png: CORE_RECT in scripts/fetch_satellite.py
const GROW = 2.5; // metres added round each model, as the measured walls stand up to this far outside the modelled ones

const KIND = (name) => (name.startsWith("cf_glass") ? 1 : name === "facade_trim" ? 2 : name.startsWith("cf_roof_") ? 3 : 0);

/** Reads the models, some at a time, in the order of their list. radius: metres round the block's middle to take them from. draco: decoder folder, or its own files. */
export async function fetchModels(radius, draco = "./node_modules/three/examples/jsm/libs/draco/gltf/") {
  const decoder = new DRACOLoader().setDecoderPath(draco), loader = new GLTFLoader().setDRACOLoader(decoder), mats = new Map();
  loader.register((parser) => ({
    name: "cf_shared", // the app's materials are shared: same name, same material. Its pictures are read once, not once per model
    loadMaterial(i) {
      const { name } = parser.json.materials[i];
      if (!mats.has(name)) mats.set(name, parser.loadMaterial(i));
      return mats.get(name);
    },
  }));
  const list = (await json("app_models.json")).models.map((m) => {
    const [lat, lon] = m.centroidLatLon;
    return { ...m, x: (lon - LON) * RAD * EARTH * Math.cos(LAT * RAD), z: -(lat - LAT) * RAD * EARTH };
  }).filter((m) => Math.hypot(m.x - CENTRE[0], m.z - CENTRE[1]) <= radius);
  let next = 0;
  const some = async () => {
    for (let m; (m = list[next++]); ) m.scene = (await loader.loadAsync(`${from.base}app_models${m.url.slice("/models".length)}`)).scene;
  };
  await Promise.all(Array.from({ length: 6 }, some));
  decoder.dispose();
  return list;
}

/** list: of fetchModels. ground(x, y): height of the land. Returns the meshes, what to add to an app height, and `inside(x, y)`: true where a model replaces the measured city. */
export async function loadModels(list, ground, U, raw) {
  const { datumM, buildings } = await json("app_terrain.json");
  const height = datumM - (await json("z0.json")).z0; // z0: metres above sea level of this city's z = 0
  const mask = new Uint8Array(N * N), byMat = new Map(), codes = [], m4 = new THREE.Matrix4();
  for (const m of list) {
    const { x, z, scene } = m;
    m.scene = null;
    const [cx, cy] = toCity(x, z), base = buildings[m.code];
    const cz = base === undefined ? ground(cx, cy) : base + height;
    m4.set(1, 0, 0, cx, 0, 0, -1, cy, 0, 1, 0, cz, 0, 0, 0, 1); // x east, y up, z south -> x east, y north, z up
    const replaces = /^[A-Z]+$/.test(m.code); // a building, not art, street furniture or a bridge
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.applyMatrix4(o.matrixWorld).applyMatrix4(m4);
      for (const k of Object.keys(g.attributes)) g.setAttribute(k, plain(g.attributes[k], k));
      g.setAttribute("aB", new THREE.BufferAttribute(new Uint16Array(g.attributes.position.count).fill(codes.length), 1)); // its texel in tLook
      if (replaces) stamp(mask, g);
      const own = byMat.get(o.material.name); // the app's materials are shared: same name, same material
      if (own) own.list.push(g);
      else byMat.set(o.material.name, { mat: o.material, list: [g] });
    });
    codes.push(m.code);
  }
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), flat = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  white.needsUpdate = flat.needsUpdate = true;
  const meshes = [], look = new THREE.DataTexture(new Uint8Array(codes.length * 4).fill(255), codes.length, 1);
  look.needsUpdate = true;
  U.tLook = { value: look };
  const lean = await new THREE.TextureLoader().loadAsync(`${from.base}app_roof_lean.png`);
  Object.assign(lean, { flipY: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const [x0, z0, w, h] = LEAN_RECT, [left, top] = toCity(x0, z0), [right, bottom] = toCity(x0 + w, z0 + h);
  U.tLean = { value: lean };
  U.uLean = { value: new THREE.Vector4(1 / (right - left), 1 / (bottom - top), -left / (right - left), -top / (bottom - top)) };
  for (const [name, { mat, list }] of byMat) {
    for (const t of [mat.map, mat.normalMap, mat.roughnessMap]) if (t) t.anisotropy = 16;
    const uniforms = { ...U, tMap: { value: mat.map ?? white }, tNrm: { value: mat.normalMap ?? flat }, tMr: { value: mat.roughnessMap ?? white }, uCol: { value: mat.color }, uMat: { value: new THREE.Vector3(mat.roughness, mat.metalness, KIND(name)) } };
    const g = mergeGeometries(list);
    g.computeBoundingSphere();
    release(g);
    const o = new THREE.Mesh(g, raw(MODEL_VERT, MODEL, { uniforms }));
    o.name = name;
    meshes.push(o);
  }
  grow(mask);
  return { dress: dresser(codes, look), meshes, codes, height, inside: (x, y) => mask[cell(y) * N + cell(x)] > 0 && Math.max(Math.abs(x), Math.abs(y)) < HALF };
}

/** Apart from loadModels, whose mask and loose geometries it would keep in memory. */
function dresser(codes, look) {
  /** of(code): { visible, tint (a colour or nothing) }, or nothing to show it as it is. True when a building came or went, false when only a
   *  tint changed, null when nothing did. */
  return function dress(of) {
    let did = null;
    codes.forEach((code, i) => {
      const l = of(code), t = l?.tint, now = [t?.r ?? 1, t?.g ?? 1, t?.b ?? 1, (l?.visible ?? true) ? 1 : 0].map((v) => Math.round(Math.min(1, v) * 255));
      const was = look.image.data.subarray(i * 4, i * 4 + 4);
      if (now.every((v, k) => v === was[k])) return;
      did = did || now[3] !== was[3];
      was.set(now);
      look.needsUpdate = true;
    });
    return did;
  };
}

/** Same layout for every file, so they merge: floats, colours as rgb. */
function plain(a, name) {
  const size = name === "color" ? 3 : a.itemSize;
  if (a.array instanceof Float32Array && a.itemSize === size && !a.isInterleavedBufferAttribute) return a;
  const out = new Float32Array(a.count * size);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = a.getComponent(i, k);
  return new THREE.BufferAttribute(out, size);
}

const cell = (m) => Math.max(0, Math.min(N - 1, Math.floor((m + HALF) / CELL)));
/** Marks the cells under each triangle. */
function stamp(mask, g) {
  const p = g.attributes.position, ix = g.index;
  for (let i = 0; i < ix.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => ix.getX(i + k)), ax = p.getX(a), ay = p.getY(a), bx = p.getX(b), by = p.getY(b), dx = p.getX(c), dy = p.getY(c);
    const area = (bx - ax) * (dy - ay) - (dx - ax) * (by - ay);
    if (Math.abs(area) < 1e-3) continue; // a wall: the roof over it marks the place
    for (let v = cell(Math.min(ay, by, dy)); v <= cell(Math.max(ay, by, dy)); v++)
      for (let u = cell(Math.min(ax, bx, dx)); u <= cell(Math.max(ax, bx, dx)); u++) {
        const x = (u + 0.5) * CELL - HALF, y = (v + 0.5) * CELL - HALF;
        const s = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area, t = ((x - ax) * (dy - ay) - (dx - ax) * (y - ay)) / area;
        if (s >= 0 && t >= 0 && s + t <= 1) mask[v * N + u] = 1;
      }
  }
}
/** Widens the mask by GROW metres, along x then along y. */
function grow(mask) {
  const r = Math.round(GROW / CELL);
  for (const step of [1, N]) {
    const was = mask.slice();
    for (let i = 0; i < was.length; i++) if (was[i]) for (let k = -r; k <= r; k++) if (i + k * step >= 0 && i + k * step < mask.length) mask[i + k * step] = 1;
  }
}
