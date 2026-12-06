import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { ModelManifest } from "../../../../schema/model";
import { readBin, type Part } from "../../bin";
import type { Tags } from "../../campus/tags";
import { loadGlb } from "../../campus/exterior";
import { dressed, onDriving, surface } from "../../life/hooks";
import { gotLines, type MoverLines } from "../../life/movers/lines";
import { reflectSky } from "../../sky";
import { cell } from "../../geometry";
import { addAll, mesh } from "../../mesh";
import { LEVELS, tierUrl } from "../../quality";
import type { Stage } from "../../stage";
import type { ModelKind } from "../../ui/models";
import type { PoiRef } from "../../ui/store";
import { MAP_KINDS, type Marks } from "./osmGround";
import { lotRef, searchable, stationRef, stopRef } from "../places/poi";
import { ladder, tierBatch, type Copy } from "./tierBatch";
import { gotBanks, type Banks } from "./snowbanks";
import { hash, pickTree, type Variant } from "./variants";

/** m under the terrain height a model's origin (its lowest point) goes by default: the floorplan ground (campus/building.ts GROUND_Y
 *  property_boundary), which props, stops and trains have stood on since the map came in. The OSM fills lie lower (MAP_KINDS y). */
const SINK = -0.5;

/** A copy of a model: map position, rotation.y, scale, instance colour, height over the terrain (default SINK). */
interface At { x: number; z: number; turn: number; size?: number; color?: THREE.Color; y?: number }
/** 0..1 per spot: a copy draws at a level while this is under the level's share (LEVELS), so a lower level shows a subset of a higher one. */
const thin = (a: { x: number; z: number }) => hash(a.x, a.z, 3);
/** Tree kinds life/nature/trees.ts flowers in spring, as lifeBloom 1, 2. */
const BLOOM = ["crabapple", "schubert_chokecherry"];

/** OpenStreetMap ground under the plans (grass, roads, water...), its trees, parked cars, bus stops, trains and street furniture,
 *  instanced per map square. `add`: the places search finds. */
export async function loadMap(st: Stage, tags: Tags, add: (places: PoiRef[]) => void) {
  const { renderer, ground, redraw, level, onLevel, part } = st;
  const [{ buf, head, body }, tiers] = await Promise.all([
    readBin<{ ground: Part[]; trees: number[]; treeKinds: string[]; cars: number[]; marks: Marks; props?: Record<string, number[]>; movers?: MoverLines; banks?: Banks }>("/bin/osm.bin"),
    fetch("/models.json").then((r) => r.json()).then((m: ModelManifest) => new Set(m.tiers), () => new Set<string>()),
  ]);
  addAll(ground, head.ground.map((p) => mesh(buf, body, p, true)));
  gotLines(head.movers && { ...head.movers, parked: head.cars, signs: { stop: head.props?.stop_sign ?? [], yield: head.props?.yield_sign ?? [] } }); // life/movers/train.ts and cars/traffic.ts drive on these
  gotBanks(head.banks); // life/winter/banks.ts draws them while snow lies
  const m = new THREE.Object3D();
  const { stops, stations, lots, trains } = head.marks;
  add(searchable(head.marks, []));
  // sign faces: one canvas atlas (a cell per stop: routes and stop number) on one merged mesh, so 1 draw call for all
  const CW = 64, CH = 80, COLS = 32;
  const atlas = document.createElement("canvas");
  atlas.width = CW * COLS;
  atlas.height = CH * Math.ceil(stops.length / COLS);
  const c = atlas.getContext("2d")!;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const faces = stops.map((s, i) => {
    const [cx, cy] = [(i % COLS) * CW, Math.floor(i / COLS) * CH];
    c.fillStyle = "#1f5fae";
    c.fillRect(cx, cy, CW, CH);
    c.fillStyle = "#fff";
    c.fillRect(cx, cy, CW, 14);
    c.fillStyle = "#1f5fae";
    c.font = "bold 11px system-ui";
    c.fillText("BUS", cx + CW / 2, cy + 7.5);
    c.fillStyle = "#fff";
    const routes = s.routes?.split(", ") ?? [];
    const rows = Array.from({ length: Math.ceil(routes.length / 3) }, (_, k) => routes.slice(3 * k, 3 * k + 3).join(" ")).slice(0, 3);
    c.font = `bold ${rows.length > 2 ? 13 : 17}px system-ui`;
    rows.forEach((r, k) => c.fillText(r, cx + CW / 2, cy + 40 + (k - (rows.length - 1) / 2) * (rows.length > 2 ? 14 : 18), CW - 6));
    c.font = "bold 11px system-ui";
    if (s.ref) c.fillText(`#${s.ref}`, cx + CW / 2, cy + CH - 8, CW - 6);
    // plane uv 0..1 -> this cell; CanvasTexture flips y, so v = 1 is the canvas top
    const g = new THREE.PlaneGeometry(0.43, 0.53);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++)
      uv.setXY(k, (cx + uv.getX(k) * CW) / atlas.width, 1 - (cy + (1 - uv.getY(k)) * CH) / atlas.height);
    m.position.set(s.x, st.y(s.x, s.z) + SINK, s.z);
    m.rotation.y = s.turn;
    m.updateMatrix();
    // in front of the plate: the pole sign's (z 0.06, 0.04 thick), or the shelter's sign moved to (2.4, 0.3)
    return g.translate(s.shelter ? 2.4 : 0, 2.55, (s.shelter ? 0.3 : 0) + 0.085).applyMatrix4(m.matrix);
  });
  if (faces.length) {
    const tex = new THREE.CanvasTexture(atlas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); // signs are seen at a slant
    part("stops").add(new THREE.Mesh(mergeGeometries(faces), new THREE.MeshLambertMaterial({ map: tex })));
  }
  for (const s of stops) tags.poi(stopRef(s), "stop", s.name, s.x, 3.5, s.z, 320, s.routes);
  for (const l of lots) tags.poi(lotRef(l), "lot", l.name, l.x, 1, l.z, 420);
  for (const s of stations) tags.poi(stationRef(s), "station", s.name, s.x, 6, s.z, Infinity);
  tags.zoom();
  redraw();

  /** Instanced meshes by model url (models/_<family>/<kind>.glb), re-pointed at the level's tier on a level change. */
  const placed = new Map<string, THREE.InstancedMesh[]>();
  /** Parked cars out driving (life/movers/cars/traffic.ts, high only), taken off the lots: the last of them by `thin`. */
  let out = 0;
  const parked = head.cars.length / 3;
  /** The parked cars' one BatchedMesh (park below) and each car's `thin`: a car shows while that is under the level's share, less those out. */
  let lot: THREE.BatchedMesh | undefined;
  const carU = Array.from({ length: parked }, (_, i) => thin({ x: head.cars[3 * i], z: head.cars[3 * i + 1] }));
  const showCars = () => {
    const s = Math.max(0, LEVELS[level()].cars - out / parked);
    if (lot) carU.forEach((u, i) => lot!.setVisibleAt(i, u < s));
  };
  onDriving((n) => {
    out = n;
    showCars();
    renderer.shadowMap.needsUpdate = true;
    redraw();
  });
  /** A kind at the level's tier (models.ts lists the _md/_lo tiers): its one mesh with the node transform baked in. */
  const model = async (url: string, l = level()) => {
    const root = await loadGlb(tierUrl(url, l, tiers));
    const one = root.getObjectByProperty("isMesh", true) as THREE.Mesh;
    root.updateMatrixWorld();
    // its own copy of the shared material, so life/ can sway trees or wave flags without moving the buildings that share it
    const mat = surface(reflectSky((one.material as THREE.Material).clone()));
    return { geo: one.geometry.clone().applyMatrix4(one.matrixWorld), mat };
  };
  /** Place copies of url's model, one instanced mesh per `square`-metre square, each with its own bounding sphere, so the camera culls
   *  the squares it cannot see. `copies(geo)`: where, given the model's geometry. */
  const instance = async (url: string, kind: ModelKind, copies: (geo: THREE.BufferGeometry) => At[]) => {
    const k = await model(url).catch((e) => console.warn("no model", url, e));
    if (!k) return;
    const cells = new Map<string, At[]>();
    for (const a of copies(k.geo)) {
      const c = cell(a.x, a.z);
      if (!cells.has(c)) cells.set(c, []);
      cells.get(c)!.push(a);
    }
    for (const list of cells.values()) {
      const im = new THREE.InstancedMesh(k.geo, k.mat, list.length);
      list.forEach(({ x, z, turn, size = 1, color, y = SINK }, i) => {
        m.position.set(x, st.y(x, z) + y, z);
        m.rotation.y = turn;
        m.scale.setScalar(size);
        m.updateMatrix();
        im.setMatrixAt(i, m.matrix);
        if (color) im.setColorAt(i, color);
      });
      im.computeBoundingSphere();
      im.castShadow = true;
      part(kind).add(im);
      placed.set(url, [...(placed.get(url) ?? []), im]);
    }
    dressed(url, placed.get(url)!);
  };
  /** Each copy as the kind of models/<name>/ its position picks by weight (variants.json); `one` places a copy of kind v. */
  const family = async <A extends { x: number; z: number; want?: string }>(name: string, kind: ModelKind, at: A[], one: (v: Variant, a: A, geo: THREE.BufferGeometry) => At | At[]) => {
    if (!at.length) return;
    const kinds: Variant[] = await (await fetch(`/models/${name}/variants.json`)).json();
    const by = new Map<Variant, A[]>();
    for (const a of at) {
      const v = pickTree(kinds, a.x, a.z, a.want);
      by.get(v)?.push(a) ?? by.set(v, [a]);
    }
    await Promise.all([...by].map(([v, list]) => instance(`/models/${name}/${v.kind}.glb`, kind, (geo) => list.flatMap((a) => one(v, a, geo)))));
  };
  const trees = Array.from({ length: head.trees.length / 4 }, (_, i) =>
    ({ x: head.trees[4 * i], z: head.trees[4 * i + 1], h: head.trees[4 * i + 2], want: head.treeKinds[head.trees[4 * i + 3]] }));
  /** Trees (tierBatch.ts): each kind at every tier of the level's ladder in one BatchedMesh, rebuilt on a level change.
   *  A LiDAR tree (osmGround.ts mergeTrees) is its measured height and picks within its kind or group; others a random size. */
  let forest: THREE.BatchedMesh | undefined;
  const plant = async () => {
    if (!LEVELS[level()].trees) return void (forest?.removeFromParent(), forest?.dispose(), (forest = undefined), redraw());
    if (!trees.length) return;
    const kinds: Variant[] = await (await fetch("/models/_trees/variants.json")).json();
    const steps = ladder(level());
    const shown = trees.filter((t) => thin(t) < LEVELS[level()].trees);
    const got = await Promise.all(kinds.map((v) => Promise.all(steps.map((l) => model(`/models/_trees/${v.kind}.glb`, l)))));
    const index = new Map(kinds.map((v, i) => [v, i]));
    // life/nature/trees.ts keeps this foliage in winter: the evergreen conifers, not larch, which drops its needles
    got.forEach((ts, k) => ts.forEach(({ geo }) => geo.setAttribute("lifeNeedle", new THREE.BufferAttribute(
      new Uint8Array(geo.attributes.position.count).fill(kinds[k].group === "c" && kinds[k].kind !== "siberian_larch" ? 1 : 0), 1))));
    // and flowers these in late May: crabapple pink (1), chokecherry white (2)
    got.forEach((ts, k) => ts.forEach(({ geo }) => geo.setAttribute("lifeBloom", new THREE.BufferAttribute(
      new Uint8Array(geo.attributes.position.count).fill(BLOOM.indexOf(kinds[k].kind) + 1), 1))));
    const b = tierBatch(got.map((ts) => ts.map((t) => t.geo)), got[0][0].mat, shown.map(({ x, z, h, want }) => {
      const v = pickTree(kinds, x, z, want);
      const { scale: [lo, hi] = [1, 1], h: H = 0 } = v;
      // on the grass: a trunk sinks into paving unseen
      return { kind: index.get(v)!, x, y: st.y(x, z) + MAP_KINDS.grass.y, z, turn: hash(x, z, 1) * 6.28,
        size: h && H ? Math.min(2.2, Math.max(0.35, h / H)) : lo + hash(x, z, 2) * (hi - lo) };
    }), steps);
    for (const t of got.flat()) t.geo.dispose(); // the batch holds its own copy
    if (forest) forest.removeFromParent(), forest.dispose();
    part("trees").add((forest = b));
    dressed("/models/_trees/batch.glb", [b]);
    renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  const xz = (a: number[], n: number) => Array.from({ length: a.length / n }, (_, i) => ({ x: a[n * i], z: a[n * i + 1], turn: n > 2 ? a[n * i + 2] : 0 }));
  /** Parked cars like the trees: each kind at every tier of the level's ladder in one BatchedMesh, rebuilt on a level change.
   *  osmGround.ts turns a car's local x along its stall, a propkit car is long along local z: a quarter turn more.
   *  The body is near-white, so the instance colour paints it; kinds without paints keep their own livery. */
  const park = async () => {
    if (!LEVELS[level()].cars) return void (lot?.removeFromParent(), lot?.dispose(), (lot = undefined), redraw());
    if (!parked) return;
    const kinds: Variant[] = await (await fetch("/models/_vehicles/variants.json")).json();
    const steps = ladder(level());
    const got = await Promise.all(kinds.map((v) => Promise.all(steps.map((l) => model(`/models/_vehicles/${v.kind}.glb`, l)))));
    const index = new Map(kinds.map((v, i) => [v, i]));
    // on the lot's parking fill; index i is car i, so carU lines up
    const b = tierBatch(got.map((ts) => ts.map((t) => t.geo)), got[0][0].mat, xz(head.cars, 3).map(({ x, z, turn }): Copy => {
      const v = pickTree(kinds, x, z), { paints } = v;
      return { kind: index.get(v)!, x, y: st.y(x, z) + MAP_KINDS.parking.y, z, turn: turn + Math.PI / 2, size: 1,
        color: paints && new THREE.Color(paints[Math.floor(hash(x, z, 1) * paints.length)]) };
    }), steps);
    for (const t of got.flat()) t.geo.dispose(); // the batch holds its own copy
    if (lot) lot.removeFromParent(), lot.dispose();
    part("cars").add((lot = b));
    dressed("/models/_vehicles/batch.glb", [b]);
    showCars();
    renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  await Promise.all([
    // most trees and cars stand on OSM fills, not plans: the grass and the lot's parking fill
    plant().catch((e) => console.warn("no trees", e)),
    park().catch((e) => console.warn("no cars", e)),
    // bus stops face the road (local +z): a shelter with its sign where OSM has shelter=yes (a bench in it where bench=yes), a pole sign elsewhere
    instance("/models/_props/bus_shelter.glb", "stops", () => stops.filter((s) => s.shelter)),
    instance("/models/_props/shelter_bench.glb", "stops", () => stops.filter((s) => s.shelter && s.bench)),
    instance("/models/_props/bus_sign.glb", "stops", () => stops.filter((s) => !s.shelter)),
    // street furniture: flat x, z, turn per copy, front along local +z
    // road furniture (map/ground/roads.ts: signal masts, pedestrian signals, *_sign) has its own switch
    ...Object.entries(head.props ?? {}).map(([kind, xzt]) => instance(`/models/_props/${kind}.glb`, /signal|_sign$/.test(kind) ? "signals" : "furniture", () => xz(xzt, 3))),
    // trains: one car lies along local +x, three cars of one kind per train
    family("_transit", "trains", trains, (_, t, geo) => {
      const len = (geo.computeBoundingBox(), geo.boundingBox!.max.x - geo.boundingBox!.min.x);
      return [-1, 0, 1].map((k) => ({ ...t, x: t.x + Math.cos(t.turn) * k * len, z: t.z - Math.sin(t.turn) * k * len }));
    }),
  ]);
  renderer.shadowMap.needsUpdate = true;
  redraw();
  // shortcut: a tier swap racing campus/exterior.ts doneLoading (Draco workers stopped mid-decode) keeps the old tier; share one load queue if seen
  onLevel(() => {
    const trees = plant().catch((e) => console.warn("no trees", e));
    const cars = park().catch((e) => console.warn("no cars", e));
    return Promise.all([trees, cars, ...[...placed].map(([url, ims]) =>
      model(url).then(({ geo, mat }) => {
        const old = ims[0].geometry;
        for (const im of ims) (im.geometry = geo), (im.material = mat), im.computeBoundingSphere();
        old.dispose();
        dressed(url, ims);
        renderer.shadowMap.needsUpdate = true;
        redraw();
      }, (e) => console.warn("no model", url, e)))]);
  });
}
