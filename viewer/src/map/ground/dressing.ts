import * as THREE from "three";
import { readBin } from "../../bin";
import { loadGlb } from "../../campus/exterior";
import { loadCarKinds, loadModels } from "../../campus/model";
import { onYearCars } from "../../campus/years/past";
import { dressed, onDriving, surface } from "../../life/hooks";
import { gotLines, type MoverLines } from "../../life/movers/lines";
import { reflectSky } from "../../lighting/sky";
import { tierUrl, type Level } from "../../quality";
import type { Stage } from "../../stage";
import { inside } from "../../geometry";
import { mats } from "../../mesh";
import type { ModelKind } from "../../ui/settings/models";
import { ui } from "../../ui/store";
import { gridReader } from "../works/built";
import { around, left, keepOff } from "../works/clear";
import { EARTH, siteGround } from "../works/draw";
import { sitesOf, type Site } from "../works/kit";
import { closedNow } from "../works/list";
import { MAP_KINDS, type Marks } from "./osmGround";
import { SHRUB } from "./planting";
import { STOP_MODELS } from "./outdoor";
import { ladder, tierBatch, type Copy } from "./instancing/tierBatch";
import { foliage, leafShadow, type CrownTier } from "./instancing/foliage";
import { isFruit, isLeaf, overTrim } from "../../life/nature/kinds";
import { glossy, paintOnly } from "../../life/movers/cars/paint";
import { parkedShade, type Parked } from "../../life/movers/cars/parked";
import { drawDetails } from "./details/draw";
import type { Details } from "./details/shown";
import { shades } from "../../life/movers/shade";
import { shapeOf } from "../../life/movers/shape";
import { kerbs, kerbsShow } from "./kerb/draw";
import { standKey, type Stands } from "./kerb/stand";
import { gotBanks, type Banks } from "./snowbanks";
import { drawRail, railY } from "./rail/draw";
import type { Railway } from "./rail/line";
import { hash, pickTree, wider, type Variant } from "./instancing/variants";
import { plantNear } from "./grown/plant";

/** Trees step down once more, to very low's crown (foliage.ts CROWN): a hull and a few cards read as a tree from there. On High, once
 *  again where a tree is some ten pixels high. */
const TREE_UNTIL: Record<CrownTier, number> = { high: 100, medium: 260, low: 420, verylow: 800, speck: Infinity };
const CAR_UNTIL: Record<Level, number> = { high: 90, medium: 280, low: Infinity, verylow: Infinity };
const PROP_UNTIL: Record<Level, number> = { high: 80, medium: 220, low: Infinity, verylow: Infinity };
/** Props whose material or matrices life/ mutates per URL (flags, traffic signals, street lamps). */
const SOLO_PROP = new Set(["signal_mast", "ped_signal"]);
/** ...or per group: kinds in one batch under one url. A lamp group shares one lens spot (models/_props/props_lamps.py). */
const GROUPS: [string, RegExp][] = [["lamp", /^lamp$|^lamp_banner/], ["road_lamp", /^road_lamp|^lamp_arc/], ["flagpole", /^flag/]];
const grouped = (k: string) => GROUPS.some(([, re]) => re.test(k));

/** A copy of a model: map position, rotation.y, scale, instance colour, height over the terrain (default the rails: the trains). */
interface At { x: number; z: number; turn: number; size?: number; color?: THREE.Color; y?: number }
/** 0..1 per spot: a copy draws at a level while this is under the share Graphics gives (quality.ts), so a lower level shows a subset of a higher one. */
const thin = (a: { x: number; z: number }) => hash(a.x, a.z, 3);
/** Tree kinds life/nature/trees.ts flowers in spring, as lifeBloom 1, 2. */
const BLOOM = ["crabapple", "schubert_chokecherry"];
/** The tree kind whose crowns stand in for shrubs (many stems: one trunk is a stub in the winter snow), and the share of its height that is crown. */
const BUSHY = "amur_maple", CROWN = 0.7;
/** Pots whose plants are modelled as a few flat faces: how tall a shrub grows over those on High, and how high over the floor, m. Its stub of a trunk ends inside the pot. */
const POTS: Record<string, [number, number]> = { tub_concrete: [0.6, 0.53], planter_round: [0.8, 0.8] };

const xz = (a: number[], n: number) => Array.from({ length: a.length / n }, (_, i) => ({ x: a[n * i], z: a[n * i + 1], turn: n > 2 ? a[n * i + 2] : 0 }));

/** What stands and moves on the map (fills/load.ts): its trees, parked cars, bus stops, trains and street furniture, instanced per map
 *  square, and the lines life/ moves along. Loaded once, when Scenery is first on. The stops, stations and car parks are searched and tagged apart (map/places/sources.ts).
 *  mouths: the paths' ends over the asphalt, which the kerbs take away. stopsIn: called each time the bus stops' models come in. */
export async function loadScenery(st: Stage, mouths: THREE.Object3D, stopsIn: () => void) {
  const { renderer, redraw, level, graphics, onLevel, part } = st;
  const tiers = await loadModels().then((m) => new Set(m.tiers), () => new Set<string>());
  // read scenery.bin in a block so long-lived onLevel/plant/park closures never pin the bank and mover JSON
  let treePts!: { x: number; z: number; h: number; want: string; up?: number }[];
  let carCoords!: number[];
  let propData!: Record<string, number[]>, propY!: Record<string, number[]>, small!: Details;
  let stops!: Marks["stops"];
  let trains!: Marks["trains"];
  let sites!: Site[];
  {
    const { head } = await readBin<{ trees: number[]; treeKinds: string[]; cars: number[]; marks: Marks; props: Record<string, number[]>; propY: Record<string, number[]>; movers: MoverLines; banks: Banks; rail: Railway; works: { bare: [number, number][][]; built: number[] } } & Details>("/bin/scenery.bin");
    void kerbs(st, [mouths]); // not before the file is in: without it all of this is tried again, and would lay the kerbs twice
    gotBanks(head.banks); // life/winter/banks.ts draws them while snow lies
    drawRail(st, head.rail);
    ({ stops, trains } = head.marks);
    treePts = Array.from({ length: head.trees.length / 4 }, (_, i) =>
      ({ x: head.trees[4 * i], z: head.trees[4 * i + 1], h: head.trees[4 * i + 2], want: head.treeKinds[head.trees[4 * i + 3]] }));
    carCoords = head.cars;
    propData = head.props;
    propY = head.propY;
    small = { details: head.details, detailY: head.detailY };
    // on an area closed since the bake nothing old stands any more
    sites = sitesOf((await closedNow()).areas, gridReader(head.works.built), head.works.bare);
    const cleared = sites.filter((s) => !s.known);
    if (cleared.length) {
      treePts = treePts.filter((t) => !cleared.some((s) => inside([t.x, t.z], s.ring)));
      carCoords = left(carCoords, cleared);
      for (const [at, y] of [[propData, propY], [small.details, small.detailY]]) for (const [k, all] of Object.entries(at)) {
        at[k] = left(all, cleared);
        if (y[k]) y[k] = left(y[k], cleared, 1, all);
      }
    }
    for (const [at, y] of [[propData, propY], [small.details, small.detailY]]) for (const [k, [h, up]] of Object.entries(POTS))
      xz(at[k] ?? [], 3).forEach((p, i) => treePts.push({ x: p.x, z: p.z, h, want: SHRUB, up: up + (y[k]?.[i] ?? MAP_KINDS.path.y) - MAP_KINDS.grass.y }));
    // life/movers/train.ts and cars/traffic.ts drive on these, no car or bus through a site
    const { roads, drives = [], bus = [] } = head.movers;
    gotLines({ ...head.movers, roads: around(roads, sites), drives: around(drives, sites), bus: keepOff(bus, sites), parked: carCoords, signs: { stop: propData.stop_sign ?? [], yield: propData.yield_sign ?? [] } });
  }
  const m = new THREE.Object3D();
  /** What stands on a kerb or its bank, while they show. */
  let raised: Stands = {};
  const raise = async () => {
    const got = kerbsShow(st) ? await readBin<{ stands: Stands }>("/bin/stands.bin").then((b) => b.head.stands, (e) => (console.warn("nothing raised beside the kerbs", e), {})) : {};
    raised = kerbsShow(st) ? got : {}; // the level may have changed meanwhile
  };
  /** The height over the terrain of a thing that stands at y on the map's fills. */
  const over = (x: number, z: number, y: number) => Math.max(y, raised[standKey(x, z)] ?? -Infinity);
  await raise();
  redraw();

  /** Instanced meshes by model url (models/_<family>/<kind>.glb), re-pointed at the level's tier on a level change. */
  const placed = new Map<string, THREE.InstancedMesh[]>();
  /** Puts those copies where they stand, again on a level change. */
  const seats: (() => void)[] = [];
  /** Parked cars out driving (life/movers/cars/traffic.ts, high only), taken off the lots: the last of them by `thin`. */
  let out = 0;
  const parked = carCoords.length / 3;
  /** The parked cars' one BatchedMesh (park below) and each car's `thin`: a car shows while that is under the level's share, less those out. */
  let lot: THREE.BatchedMesh | undefined;
  const carU = Array.from({ length: parked }, (_, i) => thin({ x: carCoords[3 * i], z: carCoords[3 * i + 1] }));
  const shade = shades(st, 1500, (x, z) => st.y(x, z) + MAP_KINDS.parking.y + 0.05, false), under = parkedShade(st, shade);
  part("cars").add(shade.mesh);
  /** A past year's counted cars in their place (campus/years/past.ts), every one drawn: thinned they would misstate the count. */
  let past: number[] | null = null;
  const showCars = () => {
    if (past) return;
    const s = Math.max(0, graphics().cars - out / parked);
    if (lot) carU.forEach((u, i) => lot!.setVisibleAt(i, u < s));
    under.changed();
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
  /** The parked trains are drawn at any distance, so at most at the medium tier. */
  const copyTier = (url: string) => (level() === "high" && url.startsWith("/models/_transit/") ? "medium" : level());
  /** Place copies of url's model: one instanced mesh when sparse (<= 250 copies), else chunked per 600 m square. */
  const instance = async (url: string, kind: ModelKind, copies: (geo: THREE.BufferGeometry) => At[]) => {
    const k = await model(url, copyTier(url)).catch((e) => console.warn("no model", url, e));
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
      const seat = () => list.forEach(({ x, z, turn, size = 1, color, y }, i) => {
        m.position.set(x, y === undefined ? (railY(x, z) ?? st.y(x, z) + MAP_KINDS.rail.y) : st.y(x, z) + over(x, z, y), z);
        m.rotation.y = turn;
        m.scale.setScalar(size);
        m.updateMatrix();
        im.setMatrixAt(i, m.matrix);
        im.instanceMatrix.needsUpdate = true;
        if (color) im.setColorAt(i, color);
      });
      seat();
      seats.push(seat);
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
    const mat = ownMat ? surface(reflectSky(src.clone())) : propMat(src);
    const copies: Copy[] = ok.flatMap((e, k) => e.at.map(({ x, z, turn, size = 1, y = MAP_KINDS.path.y }) =>
      ({ kind: k, x, y: st.y(x, z) + over(x, z, y), z, turn, size })));
    const b = tierBatch(ok.map((e) => e.tiers.map((t) => t.geo)), mat, copies, steps, PROP_UNTIL);
    for (const e of ok) for (const t of e.tiers) t.geo.dispose();
    propBatches.get(key)?.removeFromParent(), propBatches.get(key)?.dispose();
    propBatches.set(key, b);
    part(kind).add(b);
    if (kind === "stops") stopsIn();
    dressed(dressUrl, [b]);
    renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  let sharedPropMat: THREE.Material | undefined;
  const propMat = (src: THREE.Material) => (sharedPropMat ??= surface(reflectSky(src.clone())));
  const details = drawDetails(st, small, { paint: propMat, over });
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
  /** High's trees near the eye, branch by branch (grown/), and what takes them away again. */
  let near: { gone?: boolean; clear?: () => void } = {};
  const plant = async () => {
    (near.gone = true), near.clear?.(), (near = {});
    const mine = near;
    if (!graphics().scenery || !graphics().trees) return void (forest?.removeFromParent(), forest?.dispose(), (forest = undefined), redraw());
    if (!treePts.length) return;
    const kinds: Variant[] = await (await fetch("/models/_trees/variants.json")).json();
    const steps: CrownTier[] = [...ladder(level()), "verylow"];
    if (level() === "high") steps.push("speck"); // the others light a hull as the inside of a crown: black dots
    const shown = treePts.filter((t) => thin(t) < graphics().trees && (t.want !== SHRUB || level() === "high"));
    const got = await Promise.all(kinds.map((v, k) => Promise.all(steps.map(async (l) => {
      const { geo, mat } = await model(`/models/_trees/${v.kind}.glb`, l === "speck" ? "verylow" : l, false);
      const leafy = foliage(geo, l, v.group === "c", k + 1, (tint) => { const c = overTrim(tint); return isLeaf(c) ? 1 : isFruit(c) ? 0.5 : 0; });
      geo.dispose();
      return { geo: leafy, mat, model: geo };
    }))));
    if (mine.gone) return; // another level was asked for meanwhile
    const index = new Map(kinds.map((v, i) => [v, i]));
    const slim = got.map(([{ geo }]) => {
      geo.computeBoundingBox();
      const { min, max } = geo.boundingBox!;
      return (max.x - min.x + max.z - min.z) / 2 / (max.y - min.y);
    });
    // life/nature/trees.ts keeps this foliage in winter: the evergreen conifers, not larch, which drops its needles
    got.forEach((ts, k) => ts.forEach(({ geo }) => geo.setAttribute("lifeNeedle", new THREE.BufferAttribute(
      new Uint8Array(geo.attributes.position.count).fill(kinds[k].group === "c" && kinds[k].kind !== "siberian_larch" ? 1 : 0), 1))));
    // and flowers these in late May: crabapple pink (1), chokecherry white (2)
    got.forEach((ts, k) => ts.forEach(({ geo }) => geo.setAttribute("lifeBloom", new THREE.BufferAttribute(
      new Uint8Array(geo.attributes.position.count).fill(BLOOM.indexOf(kinds[k].kind) + 1), 1))));
    // trees are matte foliage and bark: Lambert skips PBR + 16-tap PMREM IBL + facade_trim roof/window shaders
    const src = got[0][0].mat as THREE.MeshStandardMaterial;
    const treeMat = surface(new THREE.MeshLambertMaterial({ color: src.color, map: src.map, vertexColors: src.vertexColors, side: THREE.DoubleSide }));
    if (level() === "high" && !graphics().ultra) treeMat.defines = { ...treeMat.defines, TREE_GROWN: "" }; // High's crowns look the same before and after the grown trees stand
    const copies = shown.map(({ x, z, h, want, up = 0 }): Copy => {
      if (want === SHRUB) { // a dense crown whose trunk and round underside are in the ground
        const kind = kinds.findIndex((v) => v.kind === BUSHY), size = (1.3 * h) / (CROWN * kinds[kind].h!);
        return { kind, off: 4, wide: 0.95 + 0.35 * hash(x, z, 4), x, y: st.y(x, z) + over(x, z, MAP_KINDS.grass.y) + up - (kinds[kind].h! * size - h), z, turn: hash(x, z, 1) * 6.28, size };
      }
      const v = pickTree(kinds, x, z, want);
      const { scale: [lo, hi] = [1, 1], h: H = 0 } = v;
      const kind = index.get(v)!, wide = level() === "high" ? wider(v.group, slim[kind], hash(x, z, 4)) : 1;
      // on the grass: a trunk sinks into paving unseen
      return { kind, wide, x, y: st.y(x, z) + over(x, z, MAP_KINDS.grass.y), z, turn: hash(x, z, 1) * 6.28,
        size: h && H ? Math.min(2.2, Math.max(0.35, h / H)) : lo + hash(x, z, 2) * (hi - lo) };
    });
    const b = tierBatch(got.map((ts) => ts.map((t) => t.geo)), treeMat, copies, steps, TREE_UNTIL);
    for (const t of got.flat()) t.geo.dispose(); // the batch holds its own copy
    if (forest) forest.removeFromParent(), forest.dispose();
    b.customDepthMaterial = leafShadow();
    b.userData.cutout = true; // post.ts: the ambient occlusion would see whole cards
    b.userData.shrubs = shown.map((t) => t.want === SHRUB); // life/nature/leaves.ts: no drifts of leaves round these
    part("trees").add((forest = b));
    dressed("/models/_trees/batch.glb", [b]);
    renderer.shadowMap.needsUpdate = true;
    redraw();
    if (level() !== "high" || graphics().ultra) return;
    const grown = plantNear(st, kinds.map((variant, k) => ({ variant, model: got[k][0].model, evergreen: variant.group === "c" && variant.kind !== "siberian_larch", bloom: BLOOM.indexOf(variant.kind) + 1 })), copies, b, mine)
      .then((clear) => {
        if (!clear) return;
        mine.gone ? clear() : (mine.clear = clear);
        renderer.shadowMap.needsUpdate = true;
        redraw();
      }, (e) => console.warn("no trees near the eye", e));
    if (/[?&]shot\b/.test(location.search)) await grown; // a test page is ready once they stand; nobody else waits for them
  };
  let parks = 0;
  /** Parked cars like the trees: each kind at every tier of the level's ladder in one BatchedMesh, rebuilt on a level change. */
  const park = async () => {
    const run = ++parks, coords = past ?? carCoords;
    if (!graphics().scenery || !graphics().cars || !coords.length) return void (under.set([], () => false), lot?.removeFromParent(), lot?.dispose(), (lot = undefined), (renderer.shadowMap.needsUpdate = true), redraw());
    const kinds: Variant[] = await loadCarKinds();
    const steps = ladder(level());
    const got = await Promise.all(kinds.map((v) => Promise.all(steps.map((l) => model(`/models/_vehicles/${v.kind}.glb`, l, false)))));
    const index = new Map(kinds.map((v, i) => [v, i]));
    const carMat = paintOnly(surface(reflectSky(got[0][0].mat.clone())));
    if (level() === "high") glossy(carMat, { value: 1 }).shadowSide = THREE.DoubleSide; // both: the bodies are open below, so their far sides alone leave a gap of light under the bumper
    const shapes = got.map((ts) => shapeOf(ts[0].geo)), stand: Parked[] = [];
    // on the lot's parking fill; index i is car i, so carU lines up
    const b = tierBatch(got.map((ts) => ts.map((t) => t.geo)), carMat, xz(coords, 3).map(({ x, z, turn }): Copy => {
      const v = pickTree(kinds, x, z), { paints } = v;
      stand.push({ shape: shapes[index.get(v)!], x, z, turn: turn + Math.PI / 2 });
      return { kind: index.get(v)!, x, y: st.y(x, z) + MAP_KINDS.parking.y, z, turn: turn + Math.PI / 2, size: 1,
        color: paints && new THREE.Color(paints[Math.floor(hash(x, z, 1) * paints.length)]) };
    }), steps, CAR_UNTIL);
    for (const t of got.flat()) t.geo.dispose(); // the batch holds its own copy
    if (run !== parks) return void b.dispose(); // another year or level was asked for meanwhile
    if (lot) lot.removeFromParent(), lot.dispose();
    part("cars").add((lot = b));
    under.set(stand, (i) => b.getVisibleAt(i));
    dressed("/models/_vehicles/batch.glb", [b]);
    showCars();
    renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  onYearCars((cars) => ((past = cars), park()));
  const stopItems = Object.entries(STOP_MODELS).map(([k, on]) => ({ url: `/models/_props/${k}.glb`, at: stops.filter(on) }));
  const propEntries = Object.entries(propData);
  /** A kind's copies, each on the map surface under it. */
  const stand = (k: string) => xz(propData[k], 3).map((a, i) => ({ ...a, y: propY[k]?.[i] ?? MAP_KINDS.path.y }));
  const furnItems = propEntries.filter(([k]) => !SOLO_PROP.has(k) && !grouped(k) && !/signal|_sign$/.test(k))
    .map(([k]) => ({ url: `/models/_props/${k}.glb`, at: stand(k) }));
  const sigItems = propEntries.filter(([k]) => !SOLO_PROP.has(k) && /signal|_sign$/.test(k))
    .map(([k]) => ({ url: `/models/_props/${k}.glb`, at: stand(k) }));
  const groupItems = GROUPS.map(([key, re]) => ({ key, items: propEntries.filter(([k]) => re.test(k)).map(([k]) => ({ url: `/models/_props/${k}.glb`, at: stand(k) })) }));
  const soloItems = propEntries.filter(([k]) => SOLO_PROP.has(k));
  // the sites closed for construction: not on the map as a past year
  const pieces = sites.flatMap((s) => s.pieces.map((p) => ({ ...p, y: p.y + (s.known ? MAP_KINDS.site.y : EARTH) })));
  const workItems = [...new Set(pieces.map((p) => p.kind))].map((k) => ({ url: `/models/_props/${k}.glb`, at: pieces.filter((p) => p.kind === k) }));
  const siteMesh = siteGround(st, sites, mats.upright);
  part("furniture").add(siteMesh);
  const today = () => {
    const on = ui.get().year === null, b = propBatches.get("works");
    if (siteMesh.visible === on && (!b || b.visible === on)) return;
    siteMesh.visible = on;
    if (b) b.visible = on;
    renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  ui.subscribe(today);
  const rebuildProps = () => Promise.all([
    batchProps("stops", "/models/_props/stops.glb", "stops", stopItems, false),
    batchProps("furniture", "/models/_props/furniture.glb", "furniture", furnItems, false),
    batchProps("signals", "/models/_props/signals.glb", "signals", sigItems, false),
    ...groupItems.map(({ key, items }) => batchProps(key, `/models/_props/${key}.glb`, "furniture", items, true)),
    batchProps("works", "/models/_props/works.glb", "furniture", workItems, false).then(today),
  ]);
  // none of it fails as a whole: it would all be loaded and placed again
  const first = Promise.all([
    // most trees and cars stand on OSM fills, not plans: the grass and the lot's parking fill
    plant().catch((e) => console.warn("no trees", e)),
    park().catch((e) => console.warn("no cars", e)),
    rebuildProps().catch((e) => console.warn("no props", e)),
    details(),
    ...soloItems.map(([k]) => instance(`/models/_props/${k}.glb`, /signal|_sign$/.test(k) ? "signals" : "furniture", () => stand(k))),
    // trains: one car lies along local +x, three cars of one kind per train
    family("_transit", "trains", trains, (_, t, geo) => {
      const len = (geo.computeBoundingBox(), geo.boundingBox!.max.x - geo.boundingBox!.min.x);
      return [-1, 0, 1].map((k) => ({ ...t, x: t.x + Math.cos(t.turn) * k * len, z: t.z - Math.sin(t.turn) * k * len }));
    }).catch((e) => console.warn("no trains", e)),
  ]);
  // shortcut: a tier swap racing campus/exterior.ts doneLoading (Draco workers stopped mid-decode) keeps the old tier; share one load queue if seen
  const again = async () => {
    await raise();
    for (const seat of seats) seat();
    const trees = plant().catch((e) => console.warn("no trees", e));
    const cars = park().catch((e) => console.warn("no cars", e));
    if (!graphics().scenery) return Promise.all([trees, cars]); // the rest is hidden: it stays as it is until Scenery is back
    const props = rebuildProps().catch((e) => console.warn("no props", e));
    return Promise.all([trees, cars, props, details(), ...[...placed].map(([url, ims]) =>
      model(url, copyTier(url)).then(({ geo, mat }) => {
        const old = ims[0].geometry;
        for (const im of ims) (im.geometry = geo), (im.material = mat), im.computeBoundingSphere();
        old.dispose();
        dressed(url, ims);
        renderer.shadowMap.needsUpdate = true;
        redraw();
      }, (e) => console.warn("no model", url, e)))]);
  };
  onLevel(() => first.then(again)); // from now, not once they are in: High's trees must not stay on a level picked meanwhile
  await first;
  renderer.shadowMap.needsUpdate = true;
  redraw();
}
