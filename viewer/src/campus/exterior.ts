// Building exterior models (.glb, Draco, EXT_texture_webp), placed on their OSM footprint.
import type * as THREE from "three";
import { ShaderChunk } from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import dracoWasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import dracoJs from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import type { BuildingModel, ModelManifest } from "../../../schema/model";
import { searchable } from "../map/places/poi";
import { tierUrl } from "../quality";
import type { Stage } from "../stage";
import { reflectSky } from "../sky";
import { patch, surface } from "../life/hooks";
import { fragDecl, world } from "../life/glsl";
import type { PoiRef } from "../ui/store";
import { pool } from "./load";
import { materialKey, modelPosition } from "./model";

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

/** Library materials whose texture has no grid of its own (models/_shared/materials/make_materials.py): read through lifeTex, so
 *  a 1-6 m tile does not repeat across a roof or wall. Brick, panels, ribs, boards and paving keep their real coursing. */
const NOISY = /^cf_(roof_(gravel|green|white|grey|black)|aggregate|precast_cream|concrete_grey|stucco)$/;
/** Trim sheet (models/_shared/TRIM.md): a planar roof stretches its roof_membrane or roof_gravel strip across the whole roof, so
 *  the strip's noise turns into streaks. Up-facing faces on those rows get the strip's mean colour (linear) under world-space noise. */
const TRIM_ROOF = `
vec4 cfTrim(sampler2D t, vec2 uv) {
  vec4 c = texture2D(t, uv);
  float n = 1.0 + 0.25 * (lifeN(vLifeW.xz / 6.0).r - 0.51) + 0.2 * (lifeN(vLifeW.xz / 0.5).r - 0.51);
  vec3 f = cross(dFdx(vLifeW), dFdy(vLifeW));
  if (abs(f.y) < 0.9 * length(f)) return c;
  if (uv.y > 0.3828 && uv.y < 0.4141) return vec4(vec3(0.631, 0.644, 0.644) * n, c.a);
  if (uv.y > 0.9844) return vec4(vec3(0.287, 0.27, 0.238) * n, c.a);
  return c;
}`;

const MAP = "texture2D( map, vMapUv )";
const mapRead = (f: string) => ShaderChunk.map_fragment.replace(MAP, `${f}( map, vMapUv )`);
// the include stays behind as a comment line: life/glsl.ts afterNormal adds its code after that text
const normalRead = ShaderChunk.normal_fragment_maps.replaceAll("texture2D( normalMap, vNormalMapUv )", "lifeTex( normalMap, vNormalMapUv )") +
  "\n// #include <normal_fragment_maps>";

/** Break the visible tiling of m's texture, if it is one of the materials above. */
function noTile(m: THREE.Material) {
  if (NOISY.test(m.name))
    patch(m, "noTile", (s) => {
      world(s);
      s.fragmentShader = s.fragmentShader
        .replace("#include <map_fragment>", mapRead("lifeTex"))
        .replace("#include <normal_fragment_maps>", normalRead);
    });
  else if (m.name === "facade_trim")
    patch(m, "trimRoof", (s) => {
      world(s);
      fragDecl(s, TRIM_ROOF);
      s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", mapRead("cfTrim"));
    });
  return m;
}

/** Materials given reflectSky, noTile and the life/ surface edits: once each, as reflectSky replaces onBeforeCompile and the materials are shared. */
const ready = new WeakSet<THREE.Material>();
const prep = (m: THREE.Material) => ready.has(m) || (ready.add(m), surface(noTile(reflectSky(m))));

/** Load a .glb with the Draco decoder; its glass and metal reflect the sky (after load, as GLTFLoader may clone materials). */
async function load(url: string) {
  const { scene } = await loader.loadAsync(url);
  scene.traverse((o) => (o as THREE.Mesh).isMesh && prep((o as THREE.Mesh).material as THREE.Material));
  return scene;
}

/** Load one exterior, positioned in world space (glTF is x east, y up, z south like the viewer). */
async function loadExterior(m: BuildingModel, url: string): Promise<THREE.Object3D> {
  const scene = await load(url);
  scene.position.set(...modelPosition(m));
  scene.name = "exterior";
  scene.userData.url = url;
  return scene;
}

/** Load a .glb that is not a building (the train, interior props). */
export const loadGlb = load;

/** Each material's own map and vertex colours, for setTextures to bring back. Not in userData: Material.clone() serialises
 *  that, which PNG-encodes the whole trim sheet on every clone of a shared material (seconds each on a phone). */
type Look = Pick<THREE.MeshStandardMaterial, "map" | "metalnessMap" | "roughnessMap" | "vertexColors" | "metalness" | "roughness"> & { color: number[] };
const textured = new WeakMap<THREE.Material, Look>();
/** Very low's look: plain matte white, like a basemap's buildings (no tint, no sky-blue glass). */
const PLAIN: Look = { map: null, metalnessMap: null, roughnessMap: null, vertexColors: false, metalness: 0, roughness: 1, color: [1, 1, 1] };

/** Show or hide the trim texture and vertex colours on one exterior (off: plain matte white). */
function setTextures(root: THREE.Object3D, on: boolean) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m?.isMeshStandardMaterial) return;
    const { map, metalnessMap, roughnessMap, vertexColors, metalness, roughness } = m;
    // TFDL is coloured by vertex colours, not the trim
    const own = textured.get(m) ?? textured.set(m, { map, metalnessMap, roughnessMap, vertexColors, metalness, roughness, color: m.color.toArray() }).get(m)!;
    const { color, ...look } = on ? own : PLAIN;
    if (m.map === look.map && m.vertexColors === look.vertexColors && m.color.equals(m.color.clone().fromArray(color))) return; // materials are shared: most models change nothing
    Object.assign(m, look);
    m.color.fromArray(color);
    m.needsUpdate = true; // USE_MAP is a shader define, so the program must recompile
  });
}

/** Stop the Draco workers once every model is in; the fresh decoder starts them again if a tier swap needs them. */
function doneLoading() {
  draco.dispose();
  loader.setDRACOLoader((draco = newDraco()));
}

/** Exterior models by building code; buildings without one show only their floors and shells.
 * `textures()`: the textures layer is on; `shown()`: called as each model comes in, to set its visibility. */
export function campusExteriors({ scene, baseY, level, onLevel }: Stage, textures: () => boolean, shown: () => void) {
  const all = new Map<string, THREE.Object3D>();
  /** The lighter tiers that exist (models.json), for tierUrl. */
  let tiers = new Set<string>();
  /** Load m at the level's tier, replacing the model shown, unless it is that tier already; a model that fails keeps the one shown. */
  async function place(m: BuildingModel) {
    const url = tierUrl(m.url, level(), tiers);
    const old = all.get(m.code);
    if (old?.userData.url === url) return;
    try {
      const o = await loadExterior(m, url);
      o.position.y = baseY(m.code, o.position.x, o.position.z);
      setTextures(o, textures());
      o.traverse((c) => (c.castShadow = c.receiveShadow = true));
      // placed for good: compose each matrix once, not on every frame
      o.traverse((c) => (c.updateMatrix(), (c.matrixAutoUpdate = false)));
      if (old) scene.remove(old), old.traverse((c) => (c as THREE.Mesh).geometry?.dispose()); // materials are shared, kept
      all.set(m.code, o);
      scene.add(o);
      shown();
    } catch (err) {
      console.error(m.code, url, err);
    }
  }
  return {
    /** The building's exterior model is shown. */
    visible: (code: string) => !!all.get(code)?.visible,
    show(on: (code: string) => boolean) {
      for (const [code, o] of all) o.visible = on(code);
    },
    textures(on: boolean) {
      for (const o of all.values()) setTextures(o, on);
    },
    /** Exterior models at the level's tier, nearest the campus centre first; a model that fails keeps the building's shell.
     * `map`: loadMap, which also decodes Draco. `add` gets the models as search places. */
    async load(map: Promise<unknown>, add: (places: PoiRef[]) => void) {
      const manifest: ModelManifest = await (await fetch("/models.json")).json();
      tiers = new Set(manifest.tiers);
      add(searchable({ stops: [], stations: [], lots: [], trains: [] }, manifest.models));
      const dist = (m: BuildingModel) => Math.hypot(...modelPosition(m));
      const models = [...manifest.models].sort((a, b) => dist(a) - dist(b));
      const loaded = pool(models.map((m) => () => place(m)), 6) // as many as the connections; the loading screen covers the map meanwhile
        .then(() => map) // its train model needs the Draco workers doneLoading stops
        .then(doneLoading);
      // a level change (Auto step-down, the Settings choice) swaps each model not at its tier: after loading, one pass at a time,
      // 4 at once as the map is blocked meanwhile
      let swaps = loaded.catch(() => {}); // load()'s caller reports a failed load
      onLevel((_, progress) => (swaps = swaps.then(() => {
        const todo = models.filter((m) => all.get(m.code)?.userData.url !== tierUrl(m.url, level(), tiers));
        let done = 0;
        return pool(todo.map((m) => () => place(m).then(() => progress(++done / todo.length))), 4);
      }).then(doneLoading)));
      await loaded;
    },
  };
}
