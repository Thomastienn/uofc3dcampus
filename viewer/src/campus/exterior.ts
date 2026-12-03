// Building exterior models (.glb, Draco, EXT_texture_webp), placed on their OSM footprint.
import type * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import dracoWasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import dracoJs from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import type { ModelManifest } from "../../../schema/model";
import { searchable } from "../map/poi";
import type { Level } from "../quality";
import type { Stage } from "../stage";
import type { PoiRef } from "../ui/store";
import { pool } from "./load";
import { materialKey, modelPosition, tierUrl, type TieredModel } from "./model";

const draco = new DRACOLoader().setDecoderPath({ js: dracoJs, wasm: dracoWasm });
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

/** Load one exterior at the tier for the graphics level, positioned in world space (glTF is x east, y up, z south like the viewer). */
async function loadExterior(m: TieredModel, level: Level): Promise<THREE.Object3D> {
  const { scene } = await loader.loadAsync(tierUrl(m, level));
  scene.position.set(...modelPosition(m));
  scene.name = "exterior";
  return scene;
}

/** Load a .glb that is not a building (the train), with the same Draco decoder. */
export const loadGlb = async (url: string) => (await loader.loadAsync(url)).scene;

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
export function campusExteriors({ scene, baseY, level }: Stage, textures: () => boolean, shown: () => void) {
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
    /** Exterior models at the graphics level's tier (a level change shows after a reload), nearest the campus centre first;
     * a model that fails keeps the building's shell. `map`: loadMap, which also
     * decodes Draco. `add` gets the models as search places. */
    async load(map: Promise<unknown>, add: (places: PoiRef[]) => void) {
      const { models }: { models: TieredModel[] } & ModelManifest = await (await fetch("/models.json")).json();
      add(searchable({ stops: [], stations: [], lots: [], trains: [] }, models));
      const tier = level();
      const dist = (m: TieredModel) => Math.hypot(...modelPosition(m));
      const jobs = [...models].sort((a, b) => dist(a) - dist(b)).map((m) => async () => {
        try {
          const o = await loadExterior(m, tier);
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
