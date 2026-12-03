// Building exterior models (.glb, Draco, EXT_texture_webp), placed on their OSM footprint.
import type * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import dracoWasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import dracoJs from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import type { BuildingModel, ModelManifest } from "../../../schema/model";
import { searchable } from "../map/poi";
import type { Stage } from "../stage";
import { reflectSky } from "../sky";
import type { PoiRef } from "../ui/store";
import { pool } from "./load";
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

/** Load a .glb with the Draco decoder; its glass and metal reflect the sky (after load, as GLTFLoader may clone materials). */
async function load(url: string) {
  const { scene } = await loader.loadAsync(url);
  scene.traverse((o) => (o as THREE.Mesh).isMesh && reflectSky((o as THREE.Mesh).material as THREE.Material));
  return scene;
}

/** Load one exterior, positioned in world space (glTF is x east, y up, z south like the viewer). */
async function loadExterior(m: BuildingModel): Promise<THREE.Object3D> {
  const scene = await load(m.url);
  scene.position.set(...modelPosition(m));
  scene.name = "exterior";
  return scene;
}

/** Load a .glb that is not a building (the train, interior props). */
export const loadGlb = load;

/** Show or hide the trim texture and vertex colours on one exterior (off: plain material colour). */
function setTextures(root: THREE.Object3D, on: boolean) {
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
const doneLoading = () => draco.dispose();

/** Exterior models by building code; buildings without one show only their floors and shells.
 * `textures()`: the textures layer is on; `shown()`: called as each model comes in, to set its visibility. */
export function campusExteriors({ scene, baseY }: Stage, textures: () => boolean, shown: () => void) {
  const all = new Map<string, THREE.Object3D>();
  return {
    /** The building's exterior model is shown. */
    visible: (code: string) => !!all.get(code)?.visible,
    show(on: (code: string) => boolean) {
      for (const [code, o] of all) o.visible = on(code);
    },
    textures(on: boolean) {
      for (const o of all.values()) setTextures(o, on);
    },
    /** Exterior models, nearest the campus centre first; a model that fails keeps the building's shell. `map`: loadMap, which also
     * decodes Draco. `add` gets the models as search places. */
    async load(map: Promise<unknown>, add: (places: PoiRef[]) => void) {
      const { models }: ModelManifest = await (await fetch("/models.json")).json();
      add(searchable({ stops: [], stations: [], lots: [], trains: [] }, models));
      const dist = (m: BuildingModel) => Math.hypot(...modelPosition(m));
      const jobs = [...models].sort((a, b) => dist(a) - dist(b)).map((m) => async () => {
        try {
          const o = await loadExterior(m);
          o.position.y = baseY(m.code, o.position.x, o.position.z);
          all.set(m.code, o);
          setTextures(o, textures());
          o.traverse((c) => (c.castShadow = c.receiveShadow = true));
          scene.add(o);
          shown();
        } catch (err) {
          console.error(m.code, err);
        }
      });
      await pool(jobs, 2);
      await map; // its train model needs the Draco workers doneLoading stops
      doneLoading();
    },
  };
}
