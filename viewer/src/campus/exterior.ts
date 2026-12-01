// Building exterior models (.glb, Draco, EXT_texture_webp), placed on their OSM footprint.
import type * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import dracoWasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import dracoJs from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import type { BuildingModel } from "../../../schema/model";
import { modelPosition } from "./model";

const draco = new DRACOLoader().setDecoderPath({ js: dracoJs, wasm: dracoWasm });
const loader = new GLTFLoader().setDRACOLoader(draco);

// All models share one trim sheet: load each material and its textures once, not once per building.
// shortcut: keyed by material name + texture URLs, so two models must not reuse a name with other factors
const materials = new Map<string, Promise<THREE.Material>>();
loader.register((parser) => ({
  name: "shared_materials",
  loadMaterial(i: number) {
    const base = new URL(parser.options.path, location.href);
    const images = (parser.json.images ?? []).map((im: { uri?: string }) => im.uri && new URL(im.uri, base).href);
    const key = `${parser.json.materials[i].name}|${images.join("|")}`;
    if (!materials.has(key)) materials.set(key, parser.loadMaterial(i));
    return materials.get(key)!;
  },
}));

/** Load one exterior, positioned in world space (glTF is x east, y up, z south like the viewer). */
export async function loadExterior(m: BuildingModel): Promise<THREE.Object3D> {
  const { scene } = await loader.loadAsync(m.url);
  scene.position.set(...modelPosition(m));
  scene.name = "exterior";
  return scene;
}

/** Load a .glb that is not a building (the train), with the same Draco decoder. */
export const loadGlb = async (url: string) => (await loader.loadAsync(url)).scene;

/** Show or hide the trim texture and vertex colours on one exterior (off: plain material colour). */
export function setTextures(root: THREE.Object3D, on: boolean) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m?.isMeshStandardMaterial) return;
    if (!("map" in m.userData)) Object.assign(m.userData, { map: m.map, vertexColors: m.vertexColors });
    m.map = on ? m.userData.map : null;
    m.vertexColors = on && m.userData.vertexColors; // TFDL is coloured by vertex colours, not the trim
    m.needsUpdate = true; // USE_MAP is a shader define, so the program must recompile
  });
}

/** Stop the Draco workers once every model is in. */
export const doneLoading = () => draco.dispose();
