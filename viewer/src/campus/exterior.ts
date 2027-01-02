// Building exterior models, placed on their OSM footprint: the plain city (exteriors/plain.ts), and above Very low the .glb files (exteriors/glb.ts) in its place.
import * as THREE from "three";
import type { BuildingModel } from "../../../schema/model";
import { plainCity, tierUrl } from "../quality";
import type { Stage } from "../stage";
import { carved } from "../explore/indoor/carve";
import type { City } from "../first/unpack";
import { unpacked } from "../first/unpacked";
import { cullOnChange } from "../unchanged";
import { drawnFlat } from "../camera/flat";
import { pool } from "./load";
import { outlines } from "./exteriors/outlines";
import { concrete, fill, wall } from "./exteriors/plain";
import type { Area } from "../map/places/closedAreas";
import type { largestFirst, seen } from "./exteriors/parts";
import { closedNow, siteModel } from "../map/works/list";
import { latLonToWorld, loadModels, modelPosition } from "./model";
import { zoned } from "./modes/zoneShader";
import { CUT, cuttable, GROW, grownShadow } from "./plan/cut";

const PLAIN = "plain";
/** What a .glb exterior needs and the plain city does not, once one is asked for. */
let glb: { load(url: string): Promise<THREE.Object3D>; done(): void; look(root: THREE.Object3D, textures: boolean): void; footing(code: string): THREE.Mesh | undefined; high(root: THREE.Object3D, on: boolean, redraw: () => void): Promise<void>; largestFirst: typeof largestFirst; seen: typeof seen } | undefined;
const glbs = async () => {
  if (glb) return glb;
  const [{ load, doneLoading }, { prep, setTextures }, { sharpU }, { readFootings }, { windows }, parts, { loadScans }] = await Promise.all([import("./exteriors/glb"), import("./exteriors/modelLook"), import("./exteriors/wear"), import("./exteriors/footings"), import("../life/light/windows/cut"), import("./exteriors/parts"), import("./exteriors/scans")]);
  const feet = await readFootings().catch((e) => (console.warn("no feet.bin: run npm run models", e), () => undefined));
  const footing = (code: string) => { const foot = feet(code); return foot && prep(foot.material as THREE.Material), foot; };
  return (glb ??= { load, done: doneLoading, look: setTextures, footing, high: (o, on, redraw) => ((sharpU.value = +on), on && loadScans(redraw), windows(o, on)), largestFirst: parts.largestFirst, seen: parts.seen });
};

/** Load a .glb that is not a building (the train, interior props). */
export const loadGlb = (url: string, bytes?: ArrayBuffer) => import("./exteriors/glb").then((m) => m.load(url, bytes));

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
 *  round: whole, its floors drawn too.
 *  grown: the world height its walls stand up to while it is being built (years/sites.ts); undefined: all of it. */
interface Entry { url: string; visible: boolean; slots: [THREE.BatchedMesh, number][]; tint?: THREE.Color; cut: boolean; round: boolean; grown?: number }
const WHITE = new THREE.Color(1, 1, 1), paint = ({ slots, tint: { r, g, b } = WHITE, cut, grown }: Entry) => slots.forEach(([batch, id]) => batch.setColorAt(id, new THREE.Vector4(r, g, b, grown !== undefined ? GROW + grown : cut ? CUT : 1)));

/** An empty batch for `shapes` of one material, `corners` and `indices` in all. */
function batch(mat: THREE.Material, shapes: number, corners: number, indices: number) {
  zoned(mat);
  carved(mat);
  cuttable(mat);
  const b = new THREE.BatchedMesh(shapes, corners, indices, mat);
  b.name = "exterior";
  b.castShadow = b.receiveShadow = true;
  if (!mat.alphaTest) b.customDepthMaterial = grownShadow;
  if (!mat.transparent) b.renderOrder = -2; // opaque buildings draw first so Early-Z skips ground and sky behind them
  return b;
}

/** Exterior models by building code; buildings without one show only their floors and shells.
 * `textures()`: the textures layer is on; `shown()`: called as each model comes in, to set its visibility. */
export function campusExteriors({ scene, baseY, graphics, level, onLevel, setExterior, warm, redraw, renderer }: Stage, textures: () => boolean, shown: () => void) {
  // the plain city's shader, built while its shapes are on their way
  const sample = batch(wall, 1, 3, 3);
  sample.setColorAt(sample.addInstance(sample.addGeometry(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)).setIndex([0, 1, 2]))), new THREE.Vector4(1, 1, 1, 1));
  warm(sample);
  const all = new Map<string, Entry>();
  setExterior((code) => all.get(code));
  const batchLive = new Map<THREE.BatchedMesh, number>();
  const lines = outlines(scene, redraw);
  /** Models loaded since the last pack(), by building code. */
  const pending = new Map<string, { url: string; root: THREE.Object3D }>();
  /** The lighter tiers that exist (models.json), for tierUrl. */
  let tiers = new Set<string>();
  /** All white, the buildings are in one small file. */
  const urlOf = (m: BuildingModel) => (plainCity(graphics()) ? PLAIN : tierUrl(unfinished(m) ?? m.url, level(), tiers));
  let closed: Area[] = [];
  const unfinished = (m: BuildingModel) => siteModel(m.url, latLonToWorld(...m.centroidLatLon), tiers, closed);
  /** One exterior in its own frame, from its .glb at `url`. */
  async function model(code: string, url: string): Promise<THREE.Object3D> {
    const g = await glbs(), o = await g.load(url), foot = g.footing(code);
    g.look(o, textures());
    await g.high(o, level() === "high", redraw);
    if (foot) o.add(foot);
    return o;
  }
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
  /** The building's entry for what `url` has, empty so far, in place of its old one. */
  function renew(code: string, url: string) {
    const old = all.get(code), e: Entry = { url, visible: old?.visible ?? true, slots: [], tint: old?.tint, cut: old?.cut ?? false, round: old?.round ?? false, grown: old?.grown };
    if (old) clearEntry(old);
    all.set(code, e);
    return e;
  }
  /** One more instance in batch `b`: its geometry `g`, of e's building, at `at`. */
  function stand(b: THREE.BatchedMesh, g: number, e: Entry, at: THREE.Matrix4) {
    const id = b.addInstance(g);
    b.setMatrixAt(id, at);
    b.setVisibleAt(id, e.visible);
    e.slots.push([b, id]);
    paint(e); // every batch has its colours from the start: a tint later needs no new shader
  }
  /** The plain city on the map, in place of whatever stands there: at once, as its file has every building. */
  function raise(models: BuildingModel[], { codes, walls, feet }: City) {
    const shape = new Map(codes.map((code, i) => [code, i])), at = new THREE.Matrix4();
    const here = models.flatMap((m) => {
      const i = shape.get(m.code), [x, , z] = modelPosition(m);
      if (i === undefined) return console.error(m.code, "not in plain.bin: run npm run models"), [];
      return [{ i, x, y: baseY(m.code, x, z), z, e: renew(m.code, PLAIN) }];
    });
    for (const [mat, block] of [[wall, walls], [concrete, feet]] as const) {
      const some = here.filter(({ i }) => block.ranges[4 * i + 1]);
      if (!some.length) continue; // clearEntry() would never find it
      const b = batch(mat, some.length, block.pos.length / 3, block.index.length);
      fill(b, block);
      for (const { i, x, y, z, e } of some) stand(b, i, e, at.makeTranslation(x, y, z));
      cullOnChange(b, block.tops);
      scene.add(b);
      batchLive.set(b, some.length);
    }
    lines.of(walls, here);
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
      renew(code, url);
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
      for (const list of bySig.values()) {
        let maxV = 0, maxI = 0;
        for (const { mesh } of list) {
          maxV += mesh.geometry.attributes.position.count;
          maxI += mesh.geometry.index?.count ?? 0;
        }
        const b = batch(mat, list.length, maxV, maxI), codes = new Set<string>(), left: (Uint32Array | undefined)[] = [];
        for (const { code, mesh } of list) {
          const g = b.addGeometry(mesh.geometry);
          left[g] = mesh.geometry.userData.left;
          stand(b, g, all.get(code)!, mesh.matrixWorld), codes.add(code);
        }
        b.computeBoundingBox();
        b.computeBoundingSphere();
        for (const [k, a] of Object.entries(b.geometry.attributes)) if (k !== "position" && a instanceof THREE.BufferAttribute) a.onUpload(releaseAttr);
        cullOnChange(b, undefined, (g, all, away, slope) => (left[g] ? glb!.seen(left[g], all, (2 * away) / (slope * renderer.domElement.height)) : all));
        scene.add(b);
        batchLive.set(b, codes.size);
      }
    }
    for (const [, { root }] of todo) root.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
  }
  /** Load m from `url`; a model that fails keeps the one shown. It joins the scene when pack() runs, not here, avoiding throwaway VBO uploads. */
  async function place(m: BuildingModel, url: string) {
    try {
      const o = await model(m.code, url), [x, , z] = modelPosition(m);
      o.position.set(x, baseY(m.code, x, z), z); // glTF is x east, y up, z south like the viewer
      o.traverse((c) => {
        c.castShadow = c.receiveShadow = true;
        const mesh = c as THREE.Mesh;
        if (mesh.isMesh && !Array.isArray(mesh.material) && !mesh.material.transparent) mesh.renderOrder = -2;
        if (mesh.geometry?.index) mesh.geometry.userData.left = glb!.largestFirst(mesh.geometry); // here, not in pack(): a few ms a model, not all at once
      });
      // placed for good: compose each matrix once, not on every frame
      o.traverse((c) => (c.updateMatrix(), (c.matrixAutoUpdate = false)));
      pending.set(m.code, { url, root: o });
    } catch (err) {
      console.error(m.code, url, err);
    }
  }
  return {
    /** Before each render: the flat 2D map (camera/flat.ts) has lines round the buildings, in place of shadows and of the concrete, which is all upright. */
    frame() {
      for (const b of batchLive.keys()) (b.receiveShadow = !drawnFlat.value), (b.visible = !drawnFlat.value || b.material !== concrete);
      lines.frame(drawnFlat.value);
    },
    /** The building's exterior model is shown whole, hiding its floors. */
    visible(code: string) { const e = all.get(code); return !!e?.visible && !e.cut && !e.round; },
    /** Resolve the visible roof or facade, even when the ground behind it is a path. `stands`: a point of a building cut open is still drawn. */
    pick(ray: THREE.Ray, far: number, stands: (at: THREE.Vector3) => boolean = () => false) {
      const cast = new THREE.Raycaster(ray.origin, ray.direction, 0, far);
      const hits = cast.intersectObjects([...batchLive.keys()], false);
      if (!hits.length) return;
      for (const h of hits) for (const [code, e] of all)
        if (e.slots.some(([b, id]) => b === h.object && id === h.batchId)) {
          if (e.grown !== undefined || (e.cut && !stands(h.point))) break; // being built, or cut away: what is behind takes the tap
          return code;
        }
    },
    /** Metres along a ray to the first model shown, or `far`. */
    reach: (ray: THREE.Ray, far: number) =>
      new THREE.Raycaster(ray.origin, ray.direction, 0, far).intersectObjects([...batchLive.keys()], false)[0]?.distance ?? far,
    /** The building's exterior model is shown cut open (plan/cut.ts). */
    cut: (code: string) => !!all.get(code)?.visible && all.get(code)!.cut,
    /** Show the exteriors `as` picks: whole, cut open over their floors, or whole round floors that show too; true when one changed. */
    show(as: (code: string) => "whole" | "cut" | "round" | false) {
      let changed = false;
      for (const [code, e] of all) {
        const v = as(code), visible = !!v, cut = v === "cut";
        if (e.cut !== cut) (changed = true), (e.cut = cut), paint(e);
        changed ||= e.visible !== visible;
        e.visible = visible;
        e.round = v === "round";
        for (const [b, id] of e.slots) b.setVisibleAt(id, visible);
      }
      if (changed) lines.changed();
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
    /** Show the building's walls up to the world height `y` only; null: as show() last said. */
    grow(code: string, y: number | null) {
      const e = all.get(code);
      if (!e || (e.grown ?? null) === y) return;
      e.grown = y ?? undefined;
      paint(e);
      for (const [b, id] of e.slots) b.setVisibleAt(id, y !== null || e.visible);
      lines.changed();
    },
    /** Each packed building's triangles as they stand on the map, for campus/modes/ and years/: `f` gets world x, z of the corners, then their heights. `only`: one building's. */
    triangles(f: (code: string, ax: number, az: number, bx: number, bz: number, cx: number, cz: number, ay: number, by: number, cy: number) => void, only?: string) {
      const m = new THREE.Matrix4(), v = [0, 1, 2].map(() => new THREE.Vector3());
      for (const [code, e] of all)
        if (!only || code === only) for (const [b, id] of e.slots) {
          const { start, count } = b.getGeometryRangeAt(b.getGeometryIdAt(id))!, { index, attributes } = b.geometry;
          b.getMatrixAt(id, m);
          for (let i = start; i < start + count; i += 3) {
            v.forEach((p, k) => p.fromBufferAttribute(attributes.position, index!.getX(i + k)).applyMatrix4(m));
            f(code, v[0].x, v[0].z, v[1].x, v[1].z, v[2].x, v[2].z, v[0].y, v[1].y, v[2].y);
          }
        }
    },
    textures(on: boolean) {
      for (const { root } of pending.values()) glb?.look(root, on);
      for (const b of batchLive.keys()) glb?.look(b, on);
    },
    /** The plain city, at every level: `plain` is there once it is on the map. Then in its place the models at the level's tier, nearest the
     * campus centre first; a model that fails keeps its plain one. They are asked for once `rest` has settled: `whole` is there when all are in.
     * `map`: loadMap, which also decodes Draco. Search finds the models by name apart (map/places/sources.ts). */
    load(map: Promise<unknown>, rest: Promise<unknown>) {
      const listed = loadModels().then((manifest) => {
        tiers = new Set(manifest.tiers);
        const dist = (m: BuildingModel) => Math.hypot(...modelPosition(m));
        return [...manifest.models].sort((a, b) => dist(a) - dist(b));
      });
      const city = async () => (raise(await listed, await unpacked("plain")), shown());
      /** Swaps each model not at its tier, n at once. */
      const swap = async (n: number, progress = (_: number) => {}) => {
        const models = await listed, todo = models.map((m) => [m, urlOf(m)] as const).filter(([m, url]) => all.get(m.code)?.url !== url);
        if (todo[0]?.[1] === PLAIN) return city();
        let done = 0;
        await pool(todo.map(([m, url]) => () => place(m, url).then(() => progress(++done / todo.length))), n);
        pack(), shown();
      };
      const plain = city();
      const whole = plain.catch(() => {}).then(() => rest).then(async () => (closed = (await closedNow()).areas)).then(() => swap(6)) // as many as the connections; the plain city too, if it did not come
        .then(() => map) // its train model needs the Draco workers doneLoading stops
        .then(() => glb?.done());
      // a level change (Auto step-down, the Settings choice): after loading, one pass at a time, 4 at once as the map is blocked meanwhile
      let swaps = whole.catch(() => {}); // load()'s caller reports a failed load
      onLevel((_, progress) => (swaps = swaps.then(() => swap(4, progress)).then(() => glb?.done())));
      return { plain, whole };
    },
  };
}
