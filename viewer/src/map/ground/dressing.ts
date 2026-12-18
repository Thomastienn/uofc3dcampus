import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { ModelManifest } from "../../../../schema/model";
import { readBin, type Part } from "../../bin";
import type { Tags } from "../../campus/tags";
import { loadGlb } from "../../campus/exterior";
import { dressed, onDriving, surface } from "../../life/hooks";
import { gotLines, type MoverLines } from "../../life/movers/lines";
import { reflectSky } from "../../sky";
import { addAll, mesh } from "../../mesh";
import { tierUrl, type Level } from "../../quality";
import type { Stage } from "../../stage";
import type { ModelKind } from "../../ui/models";
import type { PoiRef } from "../../ui/store";
import { MAP_KINDS, type Marks } from "./osmGround";
import { loadParking, withLots } from "../places/parking";
import { lotRef, searchable, stationRef, stopRef } from "../places/poi";
import { ladder, tierBatch, type Copy } from "./instancing/tierBatch";
import { foliage, leafShadow } from "./instancing/foliage";
import { isLeaf } from "../../life/nature/kinds";
import { gotBanks, type Banks } from "./snowbanks";
import { hash, pickTree, type Variant } from "./instancing/variants";

/** m under the terrain height a model's origin (its lowest point) goes by default: the old floorplan lawn height (no longer drawn),
 *  which props, stops and trains have stood on since the map came in. The OSM fills lie lower (MAP_KINDS y). */
const SINK = -0.5;
const TREE_UNTIL: Record<Level, number> = { high: 100, medium: 320, low: Infinity, verylow: Infinity };
const CAR_UNTIL: Record<Level, number> = { high: 90, medium: 280, low: Infinity, verylow: Infinity };
const PROP_UNTIL: Record<Level, number> = { high: 80, medium: 220, low: Infinity, verylow: Infinity };
/** Props whose material or matrices life/ mutates per URL (flags, traffic signals, street lamps). */
const SOLO_PROP = new Set(["flagpole", "signal_mast", "ped_signal"]);
const LAMP_PROP = new Set(["lamp", "road_lamp"]);

/** A copy of a model: map position, rotation.y, scale, instance colour, height over the terrain (default SINK). */
interface At { x: number; z: number; turn: number; size?: number; color?: THREE.Color; y?: number }
/** 0..1 per spot: a copy draws at a level while this is under the share Graphics gives (quality.ts), so a lower level shows a subset of a higher one. */
const thin = (a: { x: number; z: number }) => hash(a.x, a.z, 3);
/** Tree kinds life/nature/trees.ts flowers in spring, as lifeBloom 1, 2. */
const BLOOM = ["crabapple", "schubert_chokecherry"];

/** OpenStreetMap ground under the plans (grass, roads, water...), its trees, parked cars, bus stops, trains and street furniture,
 *  instanced per map square. `add`: the places search finds. */
export async function loadMap(st: Stage, tags: Tags, add: (places: PoiRef[]) => void) {
  const { renderer, ground, redraw, level, graphics, onLevel, part } = st;
  const tiers = await fetch("/models.json").then((r) => r.json()).then((m: ModelManifest) => new Set(m.tiers), () => new Set<string>());
  // unpack osm.bin in a block so long-lived onLevel/plant/park closures never pin the 10 MB ArrayBuffer or ground/bank/mover JSON
  let treePts!: { x: number; z: number; h: number; want: string }[];
  let carCoords!: number[];
  let propData!: Record<string, number[]>;
  let stops!: Marks["stops"];
  let trains!: Marks["trains"];
  {
    const { buf, head, body } = await readBin<{ ground: Part[]; trees: number[]; treeKinds: string[]; cars: number[]; marks: Marks; props?: Record<string, number[]>; movers?: MoverLines; banks?: Banks }>("/bin/osm.bin");
    addAll(ground, head.ground.map((p) => mesh(buf, body, p, true)));
    gotLines(head.movers && { ...head.movers, parked: head.cars, signs: { stop: head.props?.stop_sign ?? [], yield: head.props?.yield_sign ?? [] } }); // life/movers/train.ts and cars/traffic.ts drive on these
    gotBanks(head.banks); // life/winter/banks.ts draws them while snow lies
    ({ stops, trains } = head.marks);
    const { stations } = head.marks, lots = withLots(head.marks.lots, await loadParking());
    add(searchable({ ...head.marks, lots }, []));
    treePts = Array.from({ length: head.trees.length / 4 }, (_, i) =>
      ({ x: head.trees[4 * i], z: head.trees[4 * i + 1], h: head.trees[4 * i + 2], want: head.treeKinds[head.trees[4 * i + 3]] }));
    carCoords = head.cars;
    propData = head.props ?? {};
    for (const s of stops) tags.poi(stopRef(s), "stop", s.name, s.x, 3.5, s.z, 320, s.routes);
    for (const l of lots) tags.poi(lotRef(l), "lot", l.name, l.x, 1, l.z, 420);
    for (const s of stations) tags.poi(stationRef(s), "station", s.name, s.x, 6, s.z, Infinity);
  }
  const m = new THREE.Object3D();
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
    tex.onUpdate = () => (atlas.width = atlas.height = 0); // free CPU canvas once uploaded
    part("stops").add(new THREE.Mesh(mergeGeometries(faces), new THREE.MeshLambertMaterial({ map: tex })));
    for (const f of faces) f.dispose();
  }
  tags.zoom();
  redraw();

  /** Instanced meshes by model url (models/_<family>/<kind>.glb), re-pointed at the level's tier on a level change. */
  const placed = new Map<string, THREE.InstancedMesh[]>();
  /** Parked cars out driving (life/movers/cars/traffic.ts, high only), taken off the lots: the last of them by `thin`. */
  let out = 0;
  const parked = carCoords.length / 3;
  /** The parked cars' one BatchedMesh (park below) and each car's `thin`: a car shows while that is under the level's share, less those out. */
  let lot: THREE.BatchedMesh | undefined;
  const carU = Array.from({ length: parked }, (_, i) => thin({ x: carCoords[3 * i], z: carCoords[3 * i + 1] }));
  const showCars = () => {
    const s = Math.max(0, graphics().cars - out / parked);
    if (lot) carU.forEach((u, i) => lot!.setVisibleAt(i, u < s));
  };
  onDriving((n) => {
    out = n;
    showCars();
    renderer.shadowMap.needsUpdate = true;
    redraw();
  });
  /** A kind at the level's tier (models.ts lists the _md/_lo tiers): its one mesh with the node transform baked in. */
  const model = async (url: string, l = level(), ownMat = true) => {
    const root = await loadGlb(tierUrl(url, l, tiers));
    const one = root.getObjectByProperty("isMesh", true) as THREE.Mesh;
    root.updateMatrixWorld();
    const mat = ownMat ? surface(reflectSky((one.material as THREE.Material).clone())) : (one.material as THREE.Material);
    return { geo: one.geometry.applyMatrix4(one.matrixWorld), mat };
  };
  /** Place copies of url's model: one instanced mesh when sparse (<= 250 copies), else chunked per 600 m square. */
  const instance = async (url: string, kind: ModelKind, copies: (geo: THREE.BufferGeometry) => At[]) => {
    const k = await model(url).catch((e) => console.warn("no model", url, e));
    if (!k) return;
    const allCopies = copies(k.geo);
    if (!allCopies.length) return void k.geo.dispose();
    const cells = new Map<string, At[]>();
    if (allCopies.length <= 250) {
      cells.set("all", allCopies);
    } else {
      for (const a of allCopies) {
        const c = `${Math.floor(a.x / 600)},${Math.floor(a.z / 600)}`;
        if (!cells.has(c)) cells.set(c, []);
        cells.get(c)!.push(a);
      }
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
  /** Pack multiple static prop kinds sharing facade_trim into one distance-tiered BatchedMesh per ModelKind. */
  const propBatches = new Map<string, THREE.BatchedMesh>();
  const batchProps = async (key: string, dressUrl: string, kind: ModelKind, items: { url: string; at: At[] }[], ownMat: boolean) => {
    const live = items.filter((it) => it.at.length);
    if (!live.length) return;
    const steps = ladder(level());
    const loaded = await Promise.all(live.map(async (it) => ({
      at: it.at,
      tiers: await Promise.all(steps.map((l) => model(it.url, l, false).catch(() => null))),
    })));
    const ok = loaded.filter((e) => e.tiers.every(Boolean)) as { at: At[]; tiers: { geo: THREE.BufferGeometry; mat: THREE.Material }[] }[];
    if (!ok.length) return;
    const src = ok[0].tiers[0].mat;
    const mat = ownMat ? surface(reflectSky(src.clone())) : (sharedPropMat ??= surface(reflectSky(src.clone())));
    const copies: Copy[] = ok.flatMap((e, k) => e.at.map(({ x, z, turn, size = 1, y = SINK }) =>
      ({ kind: k, x, y: st.y(x, z) + y, z, turn, size })));
    const b = tierBatch(ok.map((e) => e.tiers.map((t) => t.geo)), mat, copies, steps, PROP_UNTIL);
    for (const e of ok) for (const t of e.tiers) t.geo.dispose();
    propBatches.get(key)?.removeFromParent(), propBatches.get(key)?.dispose();
    propBatches.set(key, b);
    part(kind).add(b);
    dressed(dressUrl, [b]);
    renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  let sharedPropMat: THREE.Material | undefined;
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
  /** Trees (tierBatch.ts): each kind at every tier of the level's ladder in one BatchedMesh, rebuilt on a level change. */
  let forest: THREE.BatchedMesh | undefined;
  const plant = async () => {
    if (!graphics().trees) return void (forest?.removeFromParent(), forest?.dispose(), (forest = undefined), redraw());
    if (!treePts.length) return;
    const kinds: Variant[] = await (await fetch("/models/_trees/variants.json")).json();
    const steps = ladder(level());
    const shown = treePts.filter((t) => thin(t) < graphics().trees);
    const got = await Promise.all(kinds.map((v, k) => Promise.all(steps.map(async (l) => {
      const { geo, mat } = await model(`/models/_trees/${v.kind}.glb`, l, false);
      const leafy = foliage(geo, l, v.group === "c", k + 1, isLeaf);
      geo.dispose();
      return { geo: leafy, mat };
    }))));
    const index = new Map(kinds.map((v, i) => [v, i]));
    // life/nature/trees.ts keeps this foliage in winter: the evergreen conifers, not larch, which drops its needles
    got.forEach((ts, k) => ts.forEach(({ geo }) => geo.setAttribute("lifeNeedle", new THREE.BufferAttribute(
      new Uint8Array(geo.attributes.position.count).fill(kinds[k].group === "c" && kinds[k].kind !== "siberian_larch" ? 1 : 0), 1))));
    // and flowers these in late May: crabapple pink (1), chokecherry white (2)
    got.forEach((ts, k) => ts.forEach(({ geo }) => geo.setAttribute("lifeBloom", new THREE.BufferAttribute(
      new Uint8Array(geo.attributes.position.count).fill(BLOOM.indexOf(kinds[k].kind) + 1), 1))));
    // trees are matte foliage and bark: Lambert skips PBR + 16-tap PMREM IBL + facade_trim roof/window shaders
    const src = got[0][0].mat as THREE.MeshStandardMaterial;
    const treeMat = surface(new THREE.MeshLambertMaterial({ color: src.color, map: src.map, vertexColors: src.vertexColors, side: THREE.DoubleSide }));
    const b = tierBatch(got.map((ts) => ts.map((t) => t.geo)), treeMat, shown.map(({ x, z, h, want }) => {
      const v = pickTree(kinds, x, z, want);
      const { scale: [lo, hi] = [1, 1], h: H = 0 } = v;
      // on the grass: a trunk sinks into paving unseen
      return { kind: index.get(v)!, x, y: st.y(x, z) + MAP_KINDS.grass.y, z, turn: hash(x, z, 1) * 6.28,
        size: h && H ? Math.min(2.2, Math.max(0.35, h / H)) : lo + hash(x, z, 2) * (hi - lo) };
    }), steps, TREE_UNTIL);
    for (const t of got.flat()) t.geo.dispose(); // the batch holds its own copy
    if (forest) forest.removeFromParent(), forest.dispose();
    b.customDepthMaterial = leafShadow();
    b.userData.cutout = true; // post.ts: the ambient occlusion would see whole cards
    part("trees").add((forest = b));
    dressed("/models/_trees/batch.glb", [b]);
    renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  const xz = (a: number[], n: number) => Array.from({ length: a.length / n }, (_, i) => ({ x: a[n * i], z: a[n * i + 1], turn: n > 2 ? a[n * i + 2] : 0 }));
  /** Parked cars like the trees: each kind at every tier of the level's ladder in one BatchedMesh, rebuilt on a level change. */
  const park = async () => {
    if (!graphics().cars) return void (lot?.removeFromParent(), lot?.dispose(), (lot = undefined), redraw());
    if (!parked) return;
    const kinds: Variant[] = await (await fetch("/models/_vehicles/variants.json")).json();
    const steps = ladder(level());
    const got = await Promise.all(kinds.map((v) => Promise.all(steps.map((l) => model(`/models/_vehicles/${v.kind}.glb`, l, false)))));
    const index = new Map(kinds.map((v, i) => [v, i]));
    const carMat = surface(reflectSky(got[0][0].mat.clone()));
    // on the lot's parking fill; index i is car i, so carU lines up
    const b = tierBatch(got.map((ts) => ts.map((t) => t.geo)), carMat, xz(carCoords, 3).map(({ x, z, turn }): Copy => {
      const v = pickTree(kinds, x, z), { paints } = v;
      return { kind: index.get(v)!, x, y: st.y(x, z) + MAP_KINDS.parking.y, z, turn: turn + Math.PI / 2, size: 1,
        color: paints && new THREE.Color(paints[Math.floor(hash(x, z, 1) * paints.length)]) };
    }), steps, CAR_UNTIL);
    for (const t of got.flat()) t.geo.dispose(); // the batch holds its own copy
    if (lot) lot.removeFromParent(), lot.dispose();
    part("cars").add((lot = b));
    dressed("/models/_vehicles/batch.glb", [b]);
    showCars();
    renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  const stopItems = [
    { url: "/models/_props/bus_shelter.glb", at: stops.filter((s) => s.shelter) },
    { url: "/models/_props/shelter_bench.glb", at: stops.filter((s) => s.shelter && s.bench) },
    { url: "/models/_props/bus_sign.glb", at: stops.filter((s) => !s.shelter) },
  ];
  const propEntries = Object.entries(propData);
  const furnItems = propEntries.filter(([k]) => !SOLO_PROP.has(k) && !LAMP_PROP.has(k) && !/signal|_sign$/.test(k))
    .map(([k, xzt]) => ({ url: `/models/_props/${k}.glb`, at: xz(xzt, 3) }));
  const sigItems = propEntries.filter(([k]) => !SOLO_PROP.has(k) && /signal|_sign$/.test(k))
    .map(([k, xzt]) => ({ url: `/models/_props/${k}.glb`, at: xz(xzt, 3) }));
  const lampItems = propEntries.filter(([k]) => LAMP_PROP.has(k)).map(([k, xzt]) => ({ k, at: xz(xzt, 3) }));
  const soloItems = propEntries.filter(([k]) => SOLO_PROP.has(k));
  const rebuildProps = () => Promise.all([
    batchProps("stops", "/models/_props/stops.glb", "stops", stopItems, false),
    batchProps("furniture", "/models/_props/furniture.glb", "furniture", furnItems, false),
    batchProps("signals", "/models/_props/signals.glb", "signals", sigItems, false),
    ...lampItems.map(({ k, at }) => batchProps(k, `/models/_props/${k}.glb`, "furniture", [{ url: `/models/_props/${k}.glb`, at }], true)),
  ]);
  await Promise.all([
    // most trees and cars stand on OSM fills, not plans: the grass and the lot's parking fill
    plant().catch((e) => console.warn("no trees", e)),
    park().catch((e) => console.warn("no cars", e)),
    rebuildProps().catch((e) => console.warn("no props", e)),
    ...soloItems.map(([k, xzt]) => instance(`/models/_props/${k}.glb`, /signal|_sign$/.test(k) ? "signals" : "furniture", () => xz(xzt, 3))),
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
    const props = rebuildProps().catch((e) => console.warn("no props", e));
    return Promise.all([trees, cars, props, ...[...placed].map(([url, ims]) =>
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
