// Building exterior models (.glb, Draco, EXT_texture_webp), placed on their OSM footprint.
import * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import dracoWasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import dracoJs from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import type { BuildingModel } from "../../../schema/model";
import { tierUrl } from "../quality";
import type { Stage } from "../stage";
import { carved } from "../explore/indoor/carve";
import { cullOnChange } from "../unchanged";
import { buildingsIn, pool } from "./load";
import { readFootings } from "./footings";
import { loadModels, materialKey, modelPosition } from "./model";
import { prep, setTextures } from "./modelLook";
import { zoned } from "./modes/zoneShader";
import { CUT, cuttable } from "./plan/cut";
import { bridged } from "./years/years";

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

/** Signature of a geometry's attribute layout so BatchedMesh only groups compatible geometries. */
function attrSig(g: THREE.BufferGeometry) {
  return (g.index ? "I:" : "N:") + Object.keys(g.attributes).sort()
    .map((k) => { const a = g.attributes[k]; return `${k}:${a.itemSize}:${a.array.constructor.name}:${a.normalized ? 1 : 0}`; }).join(",");
}

/** Drop a CPU buffer's backing array after GPU upload; position and index stay when shelter.ts may read them in fall. */
const releaseAttr = function (this: THREE.BufferAttribute) {
  this.array = new (this.array.constructor as new (n: number) => THREE.TypedArray)(0);
};

/** tint: multiplies the building's colours (campus/closedLook.ts), kept across tier swaps. cut: open over its floors (plan/cut.ts).
 *  stands: while it rises (years/rise.ts), the y each slot stands at. */
interface Entry { url: string; visible: boolean; slots: [THREE.BatchedMesh, number][]; tint?: THREE.Color; cut: boolean; stands?: number[] }
const WHITE = new THREE.Color(1, 1, 1), paint = ({ slots, tint: { r, g, b } = WHITE, cut }: Entry) => slots.forEach(([batch, id]) => batch.setColorAt(id, new THREE.Vector4(r, g, b, cut ? CUT : 1)));

/** Exterior models by building code; buildings without one show only their floors and shells.
 * `textures()`: the textures layer is on; `shown()`: called as each model comes in, to set its visibility. */
export function campusExteriors({ scene, baseY, level, onLevel, setExterior }: Stage, textures: () => boolean, shown: () => void) {
  const all = new Map<string, Entry>();
  setExterior((code) => all.get(code));
  const batchLive = new Map<THREE.BatchedMesh, number>();
  /** Models loaded since the last pack(), by building code. */
  const pending = new Map<string, { url: string; root: THREE.Object3D }>();
  /** What stands under the models' walls (footings.ts), read with the first of them. */
  let footings: Promise<Awaited<ReturnType<typeof readFootings>> | void> | undefined;
  /** The lighter tiers that exist (models.json), for tierUrl. */
  let tiers = new Set<string>();
  /** Release an entry's BatchedMesh slots before replacing it. */
  function clearEntry(old: Entry) {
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
  }
  /** Pack newly placed exterior meshes sharing a (material, attribute layout) into one BatchedMesh per group:
   *  ~410 building draw calls collapse into ~15 while keeping per-building visibility and frustum culling. A mesh alone in
   *  its group gets a batch of one too, so every building takes a per-building tint (setColorAt) on shared materials.
   *  A building's old model goes only here, so on a level change it stays on the map until every new one is in. */
  function pack() {
    const todo = [...pending];
    pending.clear();
    if (!todo.length) return;
    const groups = new Map<THREE.Material, Map<string, { code: string; mesh: THREE.Mesh }[]>>();
    for (const [code, { url, root }] of todo) {
      const old = all.get(code);
      if (old) clearEntry(old);
      all.set(code, { url, visible: old?.visible ?? true, slots: [], tint: old?.tint, cut: old?.cut ?? false });
      root.updateMatrixWorld(true);
      root.traverse((c) => {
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
      cuttable(mat);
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
          e.slots.push([b, id]);
          paint(e); // every batch has its colours from the start: a tint later needs no new shader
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
    for (const [, { root }] of todo) root.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
  }
  /** Load m at the level's tier, replacing the model shown, unless it is that tier already; a model that fails keeps the one shown.
   *  It joins the scene when pack() runs, not here, avoiding throwaway VBO uploads behind the loading screen. */
  async function place(m: BuildingModel) {
    const url = tierUrl(m.url, level(), tiers);
    if (all.get(m.code)?.url === url) return;
    try {
      const o = await loadExterior(m, url);
      o.position.y = baseY(m.code, o.position.x, o.position.z);
      setTextures(o, textures());
      const foot = (await footings)?.(m.code);
      if (foot) o.add(foot);
      o.traverse((c) => {
        c.castShadow = c.receiveShadow = true;
        const mesh = c as THREE.Mesh;
        if (mesh.isMesh && !Array.isArray(mesh.material) && !mesh.material.transparent) mesh.renderOrder = -2;
      });
      // placed for good: compose each matrix once, not on every frame
      o.traverse((c) => (c.updateMatrix(), (c.matrixAutoUpdate = false)));
      pending.set(m.code, { url, root: o });
    } catch (err) {
      console.error(m.code, url, err);
    }
  }
  return {
    /** The building's exterior model is shown whole, hiding its floors. */
    visible: (code: string) => !!all.get(code)?.visible && !all.get(code)!.cut,
    /** Resolve the visible roof or facade, even when the ground behind it is a path. `stands`: a point of a building cut open is still drawn. */
    pick(ray: THREE.Ray, far: number, stands: (at: THREE.Vector3) => boolean = () => false) {
      const cast = new THREE.Raycaster(ray.origin, ray.direction, 0, far);
      const hits = cast.intersectObjects([...batchLive.keys()], false);
      if (!hits.length) return;
      for (const h of hits) for (const [code, e] of all)
        if (e.slots.some(([b, id]) => b === h.object && id === h.batchId)) {
          if (e.cut && !stands(h.point)) break; // cut away: what is behind takes the tap
          return code;
        }
    },
    /** Metres along a ray to the first model shown, or `far`. */
    reach: (ray: THREE.Ray, far: number) =>
      new THREE.Raycaster(ray.origin, ray.direction, 0, far).intersectObjects([...batchLive.keys()], false)[0]?.distance ?? far,
    /** The building's exterior model is shown cut open (plan/cut.ts). */
    cut: (code: string) => !!all.get(code)?.visible && all.get(code)!.cut,
    /** Show the exteriors `as` picks, whole or cut open over their floors; true when one changed. */
    show(as: (code: string) => "whole" | "cut" | false) {
      let changed = false;
      for (const [code, e] of all) {
        const v = as(code), visible = !!v, cut = v === "cut";
        if (e.cut !== cut) (changed = true), (e.cut = cut), paint(e);
        changed ||= e.visible !== visible;
        e.visible = visible;
        for (const [b, id] of e.slots) b.setVisibleAt(id, visible);
      }
      return changed;
    },
    /** Multiply a building's colours by `c` (null: none); true when it changed. */
    tint(code: string, c: THREE.Color | null) {
      const e = all.get(code);
      if (!e || (e.tint ?? null) === c || (c && e.tint?.equals(c))) return false;
      e.tint = c ?? undefined;
      paint(e);
      return true;
    },
    /** Buildings on their way up: from wholly under the ground (k 0) to where they stand (1). A bridge that ends at one waits under it. */
    raise(codes: string[], k: number) {
      const m = new THREE.Matrix4(), box = new THREE.Box3();
      for (const [code, e] of all) {
        const up = codes.includes(code) ? k : bridged(code)?.some((c) => codes.includes(c)) ? Math.floor(k) : null;
        if (up === null) continue;
        const stands = (e.stands ??= e.slots.map(([b, id]) => (b.getMatrixAt(id, m), m.elements[13])));
        let low = Infinity, top = -Infinity;
        const at = e.slots.map(([b, id], i) => {
          const at = b.getMatrixAt(id, new THREE.Matrix4()) as THREE.Matrix4;
          at.elements[13] = stands[i];
          b.getBoundingBoxAt(b.getGeometryIdAt(id), box)!.applyMatrix4(at);
          (low = Math.min(low, box.min.y)), (top = Math.max(top, box.max.y));
          return at;
        });
        e.slots.forEach(([b, id], i) => { at[i].elements[13] -= (1 - up) * (top - low); b.setMatrixAt(id, at[i]); });
        if (up === 1) delete e.stands;
      }
    },
    /** Each packed building's triangles as they stand on the map, for campus/modes/: `f` gets world x, z of the corners, then their heights. */
    triangles(f: (code: string, ax: number, az: number, bx: number, bz: number, cx: number, cz: number, ay: number, by: number, cy: number) => void) {
      const m = new THREE.Matrix4(), v = [0, 1, 2].map(() => new THREE.Vector3());
      for (const [code, e] of all)
        for (const [s, [b, id]] of e.slots.entries()) {
          const { start, count } = b.getGeometryRangeAt(b.getGeometryIdAt(id))!, { index, attributes } = b.geometry;
          b.getMatrixAt(id, m);
          if (e.stands) m.elements[13] = e.stands[s];
          for (let i = start; i < start + count; i += 3) {
            v.forEach((p, k) => p.fromBufferAttribute(attributes.position, index!.getX(i + k)).applyMatrix4(m));
            f(code, v[0].x, v[0].z, v[1].x, v[1].z, v[2].x, v[2].z, v[0].y, v[1].y, v[2].y);
          }
        }
    },
    textures(on: boolean) {
      for (const { root } of pending.values()) setTextures(root, on);
      for (const b of batchLive.keys()) setTextures(b, on);
    },
    /** Exterior models at the level's tier, nearest the campus centre first; a model that fails keeps the building's shell.
     * `map`: loadMap, which also decodes Draco. Search finds the models by name apart (map/places/sources.ts).
     * `lifted`: the loading screen is up no more. The models show after it: on a fast connection they are all in before the first frame,
     * and that frame would then build their shaders (1.1 s on an Intel GPU) with the screen still up. */
    async load(map: Promise<unknown>, lifted: Promise<unknown>) {
      footings ??= readFootings().catch((e) => console.warn("no feet.bin: run npm run models", e));
      const manifest = await loadModels();
      tiers = new Set(manifest.tiers);
      const dist = (m: BuildingModel) => Math.hypot(...modelPosition(m));
      const models = [...manifest.models].sort((a, b) => dist(a) - dist(b));
      const loaded = pool(models.map((m) => () => place(m)), 6) // as many as the connections; behind the app in use, or behind a link's loading screen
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
        return pool(todo.map((m) => () => place(m).then(() => progress(++done / todo.length))), 4).then(() => { pack(); shown(); });
      }).then(doneLoading)));
      await loaded;
    },
  };
}
