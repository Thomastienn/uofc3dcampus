// Building exterior models (.glb, Draco, EXT_texture_webp), placed on their OSM footprint.
import * as THREE from "three";
import { ShaderChunk } from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import dracoWasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import dracoJs from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import type { BuildingModel, ModelManifest } from "../../../schema/model";
import { tierUrl } from "../quality";
import type { Stage } from "../stage";
import { reflectSky } from "../lighting/sky";
import { patch, surface } from "../life/hooks";
import { fragDecl, world } from "../life/glsl";
import { ROOF_SAT_GLSL, ROOF_SAT_MIX, SAT_GLSL, satUniforms } from "../map/ground/satellite";
import { carved } from "../explore/indoor/carve";
import { cullOnChange } from "../unchanged";
import { buildingsIn, pool } from "./load";
import { materialKey, modelPosition } from "./model";
import { zoned } from "./modes/zoneShader";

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
  bool mem = uv.y > 0.3828 && uv.y < 0.4141;
  bool grv = uv.y > 0.9844;
  if (!mem && !grv) return c;
  vec3 f = cross(dFdx(vLifeW), dFdy(vLifeW));
  if (abs(f.y) < 0.9 * length(f)) return c;
  float n = 1.0 + 0.25 * (lifeN(vLifeW.xz / 6.0).r - 0.51) + 0.2 * (lifeN(vLifeW.xz / 0.5).g - 0.51);
  return vec4(cfRoofSat((mem ? vec3(0.631, 0.644, 0.644) : vec3(0.287, 0.27, 0.238)) * n), c.a);
}`;
/** Library roof materials: the no-repeat read, with the aerial over it. */
const ROOF_TEX = `
vec4 cfRoofTex(sampler2D t, vec2 uv) {
  vec4 c = lifeTex(t, uv);
  return vec4(cfRoofSat(c.rgb), c.a);
}`;
/** Declare code (callers first: fragDecl puts each before the last) plus the aerial's GLSL and uniforms. */
function roofSat(s: THREE.WebGLProgramParametersWithUniforms, code: string) {
  Object.assign(s.uniforms, satUniforms);
  fragDecl(s, code, ROOF_SAT_GLSL, SAT_GLSL);
  const base = "vec3 lifeBase = diffuseColor.rgb;"; // world(): after it, so a green or blue photo roof is not read as lawn or water
  s.fragmentShader = s.fragmentShader.replace(base, `${base}\n${ROOF_SAT_MIX}`);
}

const MAP = "texture2D( map, vMapUv )";
const mapRead = (f: string) => ShaderChunk.map_fragment.replace(MAP, `${f}( map, vMapUv )`);

/** Break the visible tiling of m's texture, if it is one of the materials above. */
function noTile(m: THREE.Material) {
  const roof = m.name.startsWith("cf_roof_");
  if (NOISY.test(m.name))
    patch(m, roof ? "noTileRoof" : "noTile", (s) => { // own key: same-key materials share one compiled program
      world(s);
      if (roof) roofSat(s, ROOF_TEX);
      s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", mapRead(roof ? "cfRoofTex" : "lifeTex"));
    });
  else if (m.name === "facade_trim")
    patch(m, "trimRoof", (s) => {
      world(s);
      roofSat(s, TRIM_ROOF);
      s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", mapRead("cfTrim"));
    });
  return m;
}

/** Release decoded ImageBitmap CPU memory after first WebGL upload (GPU keeps its texture copy). */
const TEX_SLOTS = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"] as const;
function freeBitmaps(m: THREE.Material) {
  for (const k of TEX_SLOTS) {
    const tex = (m as unknown as Record<string, THREE.Texture | null | undefined>)[k];
    if (tex && !tex.onUpdate) {
      tex.onUpdate = () => {
        if (tex.image instanceof ImageBitmap && tex.image.width > 0) tex.image.close();
        tex.onUpdate = null;
      };
    }
  }
  return m;
}

/** Purely matte materials (no metal/roughness map, roughness >= 0.75) skip skyMap PMREM reflections. */
const needsSky = (m: THREE.Material) => !(m instanceof THREE.MeshStandardMaterial) || !!m.metalnessMap || !!m.roughnessMap || m.metalness > 0.05 || m.roughness < 0.75;
/** Materials given reflectSky, noTile and the life/ surface edits: once each, as reflectSky replaces onBeforeCompile and the materials are shared. */
const ready = new WeakSet<THREE.Material>();
const prep = (m: THREE.Material) => ready.has(m) || (ready.add(m), surface(noTile(freeBitmaps(needsSky(m) ? reflectSky(m) : m))));

let inflight = 0, disposeWanted = false;

/** Stop the Draco workers once no GLB decode is in flight; the fresh decoder starts them again if a tier swap needs them. */
function doneLoading() {
  if (inflight > 0) return void (disposeWanted = true);
  disposeWanted = false;
  draco.dispose();
  loader.setDRACOLoader((draco = newDraco()));
}

/** Load a .glb with the Draco decoder; its glass and metal reflect the sky (after load, as GLTFLoader may clone materials). */
async function load(url: string) {
  await buildingsIn;
  inflight++;
  try {
    const { scene } = await loader.loadAsync(url);
    scene.traverse((o) => (o as THREE.Mesh).isMesh && prep((o as THREE.Mesh).material as THREE.Material));
    return scene;
  } finally {
    if (--inflight === 0 && disposeWanted) doneLoading();
  }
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
/** Scenery off's look (Very low): plain matte white, like a basemap's buildings (no tint, no sky-blue glass). */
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

/** Signature of a geometry's attribute layout so BatchedMesh only groups compatible geometries. */
function attrSig(g: THREE.BufferGeometry) {
  return (g.index ? "I:" : "N:") + Object.keys(g.attributes).sort()
    .map((k) => { const a = g.attributes[k]; return `${k}:${a.itemSize}:${a.array.constructor.name}:${a.normalized ? 1 : 0}`; }).join(",");
}

/** Drop a CPU buffer's backing array after GPU upload; position and index stay when shelter.ts may read them in fall. */
const releaseAttr = function (this: THREE.BufferAttribute) {
  this.array = new (this.array.constructor as new (n: number) => THREE.TypedArray)(0);
};

/** tint: multiplies the building's colours (campus/closedLook.ts), kept across tier swaps. */
interface Entry { url: string; visible: boolean; root?: THREE.Object3D; slots?: [THREE.BatchedMesh, number][]; tint?: THREE.Color }
const WHITE = new THREE.Color(1, 1, 1);

/** Exterior models by building code; buildings without one show only their floors and shells.
 * `textures()`: the textures layer is on; `shown()`: called as each model comes in, to set its visibility. */
export function campusExteriors({ scene, baseY, level, onLevel, setExterior }: Stage, textures: () => boolean, shown: () => void) {
  const all = new Map<string, Entry>();
  setExterior((code) => all.get(code));
  const batchLive = new Map<THREE.BatchedMesh, number>();
  const pending = new Set<string>();
  /** The lighter tiers that exist (models.json), for tierUrl. */
  let tiers = new Set<string>();
  /** Release an entry's current scene object or BatchedMesh slots before replacing it. */
  function clearEntry(old: Entry) {
    if (old.root) {
      scene.remove(old.root);
      old.root.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
      old.root = undefined;
    }
    if (old.slots) {
      const seen = new Set<THREE.BatchedMesh>();
      for (const [b, id] of old.slots) {
        b.setVisibleAt(id, false);
        seen.add(b);
      }
      for (const b of seen) {
        const left = (batchLive.get(b) ?? 1) - 1;
        if (left <= 0) scene.remove(b), b.dispose(), batchLive.delete(b);
        else batchLive.set(b, left);
      }
      old.slots = undefined;
    }
  }
  /** Pack newly placed exterior meshes sharing a (material, attribute layout) into one BatchedMesh per group:
   *  ~410 building draw calls collapse into ~15 while keeping per-building visibility and frustum culling. A mesh alone in
   *  its group gets a batch of one too, so every building takes a per-building tint (setColorAt) on shared materials. */
  function pack() {
    const todo = [...pending];
    pending.clear();
    if (!todo.length) return;
    const groups = new Map<THREE.Material, Map<string, { code: string; mesh: THREE.Mesh }[]>>();
    for (const code of todo) {
      const e = all.get(code);
      if (!e?.root) continue;
      e.root.updateMatrixWorld(true);
      e.root.traverse((c) => {
        const mesh = c as THREE.Mesh;
        if (!mesh.isMesh || Array.isArray(mesh.material)) return;
        const m = mesh.material, sig = attrSig(mesh.geometry);
        let bySig = groups.get(m);
        if (!bySig) groups.set(m, (bySig = new Map()));
        let list = bySig.get(sig);
        if (!list) bySig.set(sig, (list = []));
        list.push({ code, mesh });
      });
    }
    for (const [mat, bySig] of groups) {
      zoned(mat);
      carved(mat);
      for (const list of bySig.values()) {
        let maxV = 0, maxI = 0;
        for (const { mesh } of list) {
          maxV += mesh.geometry.attributes.position.count;
          maxI += mesh.geometry.index?.count ?? 0;
        }
        const b = new THREE.BatchedMesh(list.length, maxV, maxI, mat);
        b.name = "exterior";
        b.castShadow = b.receiveShadow = true;
        if (!mat.transparent) b.renderOrder = -2; // opaque buildings draw first so Early-Z skips ground and sky behind them
        const codes = new Set<string>();
        for (const { code, mesh } of list) {
          const gId = b.addGeometry(mesh.geometry);
          const id = b.addInstance(gId);
          b.setMatrixAt(id, mesh.matrixWorld);
          b.setVisibleAt(id, all.get(code)!.visible);
          const e = all.get(code)!;
          b.setColorAt(id, e.tint ?? WHITE); // every batch has its colours from the start: a tint later needs no new shader
          (e.slots ??= []).push([b, id]);
          codes.add(code);
        }
        b.computeBoundingBox();
        b.computeBoundingSphere();
        for (const [k, a] of Object.entries(b.geometry.attributes)) if (k !== "position" && a instanceof THREE.BufferAttribute) a.onUpload(releaseAttr);
        cullOnChange(b);
        scene.add(b);
        batchLive.set(b, codes.size);
      }
    }
    for (const code of todo) {
      const e = all.get(code);
      if (!e?.root) continue;
      scene.remove(e.root);
      e.root.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
      e.root = undefined;
    }
  }
  /** Load m at the level's tier, replacing the model shown, unless it is that tier already; a model that fails keeps the one shown.
   *  `defer`: hold off adding to the scene until pack() runs, avoiding throwaway VBO uploads behind the loading screen. */
  async function place(m: BuildingModel, defer = false) {
    const url = tierUrl(m.url, level(), tiers);
    const old = all.get(m.code);
    if (old?.url === url) return;
    try {
      const o = await loadExterior(m, url);
      o.position.y = baseY(m.code, o.position.x, o.position.z);
      setTextures(o, textures());
      o.traverse((c) => {
        c.castShadow = c.receiveShadow = true;
        const mesh = c as THREE.Mesh;
        if (mesh.isMesh && !Array.isArray(mesh.material) && !mesh.material.transparent) mesh.renderOrder = -2;
      });
      // placed for good: compose each matrix once, not on every frame
      o.traverse((c) => (c.updateMatrix(), (c.matrixAutoUpdate = false)));
      const vis = old ? old.visible : true;
      if (old) clearEntry(old);
      o.visible = vis;
      all.set(m.code, { url, visible: vis, root: o, tint: old?.tint });
      if (defer) pending.add(m.code);
      else scene.add(o), shown();
    } catch (err) {
      console.error(m.code, url, err);
    }
  }
  return {
    /** The building's exterior model is shown. */
    visible: (code: string) => !!all.get(code)?.visible,
    /** Resolve the visible roof or facade, even when the ground behind it is a path. */
    pick(ray: THREE.Ray, far: number) {
      const cast = new THREE.Raycaster(ray.origin, ray.direction, 0, far);
      const hit = cast.intersectObjects([...batchLive.keys()], false)[0];
      if (!hit) return;
      for (const [code, e] of all)
        if (e.slots?.some(([b, id]) => b === hit.object && id === hit.batchId)) return code;
    },
    /** Metres along a ray to the first model shown, or `far`. */
    reach: (ray: THREE.Ray, far: number) =>
      new THREE.Raycaster(ray.origin, ray.direction, 0, far).intersectObjects([...batchLive.keys()], false)[0]?.distance ?? far,
    /** Show the exteriors `on` picks; true when one changed. */
    show(on: (code: string) => boolean) {
      let changed = false;
      for (const [code, e] of all) {
        const v = on(code);
        changed ||= e.visible !== v;
        e.visible = v;
        if (e.root) e.root.visible = v;
        if (e.slots) for (const [b, id] of e.slots) b.setVisibleAt(id, v);
      }
      return changed;
    },
    /** Multiply a building's colours by `c` (null: none); true when it changed. */
    tint(code: string, c: THREE.Color | null) {
      const e = all.get(code);
      if (!e || (e.tint ?? null) === c || (c && e.tint?.equals(c))) return false;
      e.tint = c ?? undefined;
      for (const [b, id] of e.slots ?? []) b.setColorAt(id, c ?? WHITE);
      return true;
    },
    /** Each packed building's triangles as they stand on the map, for campus/modes/: `f` gets world x, z of the corners. */
    triangles(f: (code: string, ax: number, az: number, bx: number, bz: number, cx: number, cz: number) => void) {
      const m = new THREE.Matrix4(), v = [0, 1, 2].map(() => new THREE.Vector3());
      for (const [code, e] of all)
        for (const [b, id] of e.slots ?? []) {
          const { start, count } = b.getGeometryRangeAt(b.getGeometryIdAt(id))!, { index, attributes } = b.geometry;
          b.getMatrixAt(id, m);
          for (let i = start; i < start + count; i += 3) {
            v.forEach((p, k) => p.fromBufferAttribute(attributes.position, index!.getX(i + k)).applyMatrix4(m));
            f(code, v[0].x, v[0].z, v[1].x, v[1].z, v[2].x, v[2].z);
          }
        }
    },
    textures(on: boolean) {
      for (const e of all.values()) if (e.root) setTextures(e.root, on);
      for (const b of batchLive.keys()) setTextures(b, on);
    },
    /** Exterior models at the level's tier, nearest the campus centre first; a model that fails keeps the building's shell.
     * `map`: loadMap, which also decodes Draco. Search finds the models by name apart (map/places/sources.ts).
     * `lifted`: the loading screen is up no more. The models show after it: on a fast connection they are all in before the first frame,
     * and that frame would then build their shaders (1.1 s on an Intel GPU) with the screen still up. */
    async load(map: Promise<unknown>, lifted: Promise<unknown>) {
      const manifest: ModelManifest = await (await fetch("/models.json")).json();
      tiers = new Set(manifest.tiers);
      const dist = (m: BuildingModel) => Math.hypot(...modelPosition(m));
      const models = [...manifest.models].sort((a, b) => dist(a) - dist(b));
      const loaded = pool(models.map((m) => () => place(m, true)), 6) // as many as the connections; behind the app in use, or behind a link's loading screen
        .then(() => lifted)
        .then(() => { pack(); shown(); })
        .then(() => map) // its train model needs the Draco workers doneLoading stops
        .then(doneLoading);
      // a level change (Auto step-down, the Settings choice) swaps each model not at its tier: after loading, one pass at a time,
      // 4 at once as the map is blocked meanwhile
      let swaps = loaded.catch(() => {}); // load()'s caller reports a failed load
      onLevel((_, progress) => (swaps = swaps.then(() => {
        const todo = models.filter((m) => all.get(m.code)?.url !== tierUrl(m.url, level(), tiers));
        let done = 0;
        return pool(todo.map((m) => () => place(m, true).then(() => progress(++done / todo.length))), 4).then(() => { pack(); shown(); });
      }).then(doneLoading)));
      await loaded;
    },
  };
}
