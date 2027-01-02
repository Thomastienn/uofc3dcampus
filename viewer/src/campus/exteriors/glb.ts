// Loads .glb models (Draco, EXT_texture_webp). Its own chunk, with the decoder and the materials' look: Very low draws no .glb (plain.ts).
import * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import dracoWasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import dracoJs from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import { buildingsIn } from "../load";
import { materialKey } from "../model";
import { prep } from "./modelLook";

const newDraco = () => new DRACOLoader().setDecoderPath({ js: dracoJs, wasm: dracoWasm });
let draco = newDraco();
const loader = new GLTFLoader().setDRACOLoader(draco);

// All models share one trim sheet: load each material and its textures once, not once per building.
const materials = new Map<string, Promise<THREE.Material>>();
type Registry = { get(k: string): unknown; add(k: string, v: unknown): void };
const copies = new Map<string, unknown>();
loader.register((parser) => {
  // GLTFLoader copies a material for meshes with vertex colours (the baked AO), keyed by its uuid but cached per file:
  // keep those copies across files too, or every building gets its own
  const p = parser as unknown as { cache: Registry }, own = p.cache;
  const copy = (k: string) => k.startsWith("ClonedMaterial:");
  p.cache = { ...own, get: (k) => (copy(k) ? copies.get(k) : own.get(k)), add: (k, v) => void (copy(k) ? copies.set(k, v) : own.add(k, v)) };
  return {
    name: "shared_materials",
    loadMaterial(i: number) {
      const base = new URL(parser.options.path, location.href);
      const images = (parser.json.images ?? []).map((im: { uri?: string }) => im.uri && new URL(im.uri, base).href);
      const key = materialKey(parser.json, images, i);
      if (!materials.has(key)) materials.set(key, parser.loadMaterial(i));
      return materials.get(key)!;
    },
  };
});

let inflight = 0, disposeWanted = false;

/** Stop the Draco workers once no GLB decode is in flight; the fresh decoder starts them again if a tier swap needs them. */
export function doneLoading() {
  if (inflight > 0) return void (disposeWanted = true);
  disposeWanted = false;
  draco.dispose();
  loader.setDRACOLoader((draco = newDraco()));
}

/** Load a .glb (or `bytes`, one cut out of a pack) with the Draco decoder; its glass and metal reflect the sky (after load, as GLTFLoader may clone materials). */
export async function load(url: string, bytes?: ArrayBuffer) {
  await buildingsIn;
  inflight++;
  try {
    const { scene } = await (bytes ? loader.parseAsync(bytes, THREE.LoaderUtils.extractUrlBase(url)) : loader.loadAsync(url));
    scene.traverse((o) => (o as THREE.Mesh).isMesh && prep((o as THREE.Mesh).material as THREE.Material));
    return scene;
  } finally {
    if (--inflight === 0 && disposeWanted) doneLoading();
  }
}
