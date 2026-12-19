import "./unchanged"; // patches three before anything builds the scene
import * as THREE from "three";
import type { Room } from "./campus/floors";
import { campusScene, type Built, type BuiltFloor } from "./campus/scene";
import { campusTags } from "./campus/tags";
import { loadAcademic, loadDining } from "./campus/facts/facts";
import { floorPlans } from "./campus/plans";
import { buildingsIn, campusFiles, loadBuildings } from "./campus/load";
import { batchWarmer } from "./campus/floorBatch";
import { MAIN, siteOf } from "./campus/sites";
import { campusFraming } from "./camera/framing";
import { exploreView } from "./explore/explore";
import { loadMap } from "./map/ground/dressing";
import { satelliteGround } from "./map/ground/satellite";
import { readTraffic, type Traffic } from "./life/movers/cars/rush";
import { surroundings } from "./map/ground/surroundings";
import { campusBox, located } from "./map/location/gps";
import { levelOf } from "./map/location/floorTrack";
import { locator } from "./map/location/here";
import { floorWatch } from "./map/location/floorWatch";
import { roomsNearYou } from "./map/location/nearRooms";
import { shownPins } from "./map/places/shown.ts";
import { occupancyLabels } from "./occupancy/labels.ts";
import { osmLayer } from "./osm/layer.ts";
import { gpsFollow } from "./route/walkthrough/follow";
import type { Mode } from "./camera/camera";
import { cameraModes } from "./camera/cameraModes";
import { droneView } from "./camera/drone";
import { topDown } from "./camera/topDown";
import { campusExteriors, loadGlb } from "./campus/exterior";
import { closedLook } from "./campus/closedLook";
import { gone, onYear } from "./campus/years/past";
import { mapZones } from "./campus/modes/zones";
import { propMeshes } from "./interior/propMeshes";
import { devGraph } from "./dev/navGraph";
import { groundAt } from "./dev/groundAt";
import { devLog } from "./dev/devLog";
import { devApi, settled } from "./dev/api";
import { flyTo } from "./dev/flyTo";
import { perfHud } from "./dev/perf";
import { walkClip } from "./interior/walkClip";
import { stage } from "./stage";
import { life } from "./life/life";
import { seasonal } from "./life/seasonal";
import { readBin } from "./bin";
import { decodeTerrain, type TerrainBin } from "./map/ground/terrain";
import { navGraph, router } from "./route/route";
import { campusSearch } from "./search";
import { isPlace } from "./map/places/places";
import { loadSources } from "./map/places/sources";
import { minimap } from "./route/walkthrough/minimap";
import { playback } from "./route/walkthrough/playback";
import { routeViews } from "./camera/walkView";
import { viewLink } from "./camera/link";
import { addCredits, bind, ui, type Layer, type PoiRef, type Spot } from "./ui/store";
import { LABEL_KINDS, LABELS_KEY, readLabels, type LabelKind, type Labels } from "./ui/labels";
import { exteriorKind, MODEL_KINDS, MODELS_KEY, readModels, type ModelKind, type Models } from "./ui/models";
import { CLOCK_KEY, readClock } from "./life/clock";
import { BARE } from "./quality";
import { built, setClock } from "./life/hooks";
import "./style.css";
import "./explore/controls/explore.css";
import "@astryxdesign/theme-neutral/fonts.css"; // Figtree for the loading screen too, before the overlay chunk
import { boot } from "./boot";
import { startOffline } from "./offline/offline";
import "./map/places/places.css";

/** ?dev in the URL: draw the navigation graph (scripts/build_graph.py) over the plans. */
const dev = new URLSearchParams(location.search).has("dev");
if (dev) devLog();

// ---------- scene ----------

const app = document.getElementById("app")!;
// the overlay (React + Astryx) is its own chunk, asked for first: it downloads while the scene below is set up, and mounts once this file has run
const overlay = import("./ui/mount").then((m) => m.mountUI(app));
/** Renderer, scene, camera, sky, lights, terrain and the render loop (stage.ts). */
// the Time of day and Season picks, before life/ first reads them
ui.set({ clock: readClock(() => localStorage.getItem(CLOCK_KEY)) });
const st = stage(app);
const { bus, animal, plow } = life(st);
const { renderer, labels, scene, camera, controls, ground, redraw } = st;
const warm = batchWarmer(renderer, camera); // route buildings' floors to the GPU ahead of the walk
const camMoved = () => (tags.zoom(), redraw());
const views = routeViews(camera, () => walker.current!, () => walker.place(), camMoved);
/** 2D / 3D map and the compass (camera/topDown.ts). */
const top = topDown(camera, controls, labels.domElement);
const explore = exploreView(st, () => ({
  campus, exteriors, clip, fill: (b) => { if (!filled.has(b.id)) fillFloors(b); return b.fill(); },
  refresh: () => { showExteriors(); tags.zoom(); st.invalidateAO(); },
}));
const cam = cameraModes(camera, controls, labels.domElement, { ...views, drone: droneView(camera, camMoved), explore },
  { pick, esc: () => walker.current && route.clear(), changed: viewChanged, redraw, offset: top.offset });
const { look } = cam;
const { saveCampus, goToCampus, frameSites } = campusFraming(st.y, look);
/** URL links: ?b, ?floor, ?place, #cam, ?off, ?shot (camera/link.ts). */
const link = viewLink({ camera, controls, y: st.y, go: cam.go, redraw, settled: () => settled(st, cam), dev });
/** ?dev fly-to: next bus, animal, sidewalk plow (dev/flyTo.ts). */
const { nextBus, nextAnimal, goToPlow } = flyTo({ bus, animal, plow }, look, dev);
/** GPS you-are-here dot (map/location/here.ts). */
const gps = locator({ scene, camera, groundY: st.y, redraw, look: (at, size) => look(at, size, 1200) });
st.run((dt) => {
  warm.frame();
  walker.frame(dt);
  cam.frame(dt);
}, () => (top.project(), tags.frame(), props.frame(), gps.frame()), dev ? perfHud(renderer, redraw, st.level) : undefined);

// ---------- building geometry (baked offline by bake.ts) ----------

/** Loaded buildings, the selected one and the floor spacing (campus/scene.ts). */
const campus = campusScene(st.y);

/** Building, room and place tags and the search pin (campus/tags.ts). */
const tags = campusTags(st, campus);
occupancyLabels(st, campus);
const osmMap = osmLayer(st, (at, size) => look(at, size, 1200));
/** The shown floor's plan overlay and the raster-only floors (campus/plans.ts). */
const plans = floorPlans(st);
/** Exterior models by building code (campus/exterior.ts). */
const exteriors = campusExteriors(st, () => layer("textures") && st.graphics().scenery, showExteriors);
/** The route's closed tint and the shutters, at the route's clock (campus/closedLook.ts). */
const closed = closedLook(st, exteriors.tint);
mapZones(st, exteriors.triangles);
const sat = satelliteGround(st);
const surr = surroundings(st, loadGlb);
/** Interior props, instanced and restacked with their floors (interior/propMeshes.ts). */
const props = propMeshes(st, campus, (code) => exteriors.visible(code) || gone(code));
/** ?dev: the navigation graph over the plans (dev/navGraph.ts). */
const graph = dev ? devGraph(st, campus, navGraph) : null;
/** Walk-in floor tracking: building and floor from the entrance, elevators and stairs (map/location/floorWatch.ts). */
const track = floorWatch(campus, { select, showFloor, setLevel: gps.setLevel });

// ---------- UI: the React overlay (ui/App.tsx) reads `ui` state and calls the actions bound at the end ----------

ui.set({ dev }), onYear(() => (setModels(ui.get().models), tags.year()));
const layer = (l: Layer) => ui.get().layers[l];
/** Progress text while a floor plan renders; "" hides it, back to `idle`: what still loads behind the lifted loading screen. */
let idle = "";
const status = (loading: string) => ui.set({ loading: loading || idle });

function setVisible(name: string, on: boolean) {
  for (const b of campus.buildings()) b.group.traverse((o) => o.name === name && (o.visible = on));
  st.invalidateAO();
  redraw();
}

function setLayer(l: Layer, on: boolean) {
  ui.set({ layers: { ...ui.get().layers, [l]: on } });
  if (l === "ground") (ground.visible = on), (renderer.shadowMap.needsUpdate = true), redraw();
  else if (l === "walls") setVisible("wall", on);
  else if (l === "shells") setVisible("shell", on);
  else if (l === "textures") exteriors.textures(on && st.graphics().scenery), redraw();
  else if (l === "graph") setVisible("nav", on);
}

/** Save a setting. Storage blocked: the switch works, it is just not remembered. */
const remember = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch {} };

/** Show the tag categories that are on (style.css hides each `no-<kind>`) and remember them. */
function setLabels(l: Labels) {
  ui.set({ labels: l });
  for (const k of Object.keys(LABEL_KINDS) as LabelKind[]) labels.domElement.classList.toggle(`no-${k}`, !l[k]);
  if (link.keep) remember(LABELS_KEY, JSON.stringify(l));
}
setLabels(readLabels(() => localStorage.getItem(LABELS_KEY)));

/** Show the model kinds that are on (stage.ts parts; exteriors by code in showExteriors) and remember them. Scenery off hides
 *  the BARE kinds whatever the switches say; they come back as set on leaving it. */
function setModels(m: Models) {
  ui.set({ models: m });
  const bare = !st.graphics().scenery;
  const still = ui.get().traffic === "off" || ui.get().year !== null; // hides the moving cars, buses and plow (traffic.ts parks none either): a past year shows counted cars only
  for (const k of Object.keys(MODEL_KINDS) as ModelKind[]) st.part(k).visible = m[k] && !(bare && BARE.includes(k)) && !(still && k === "traffic");
  surr.setEnabled(m.surroundings);
  if (link.keep) remember(MODELS_KEY, JSON.stringify(m));
  showExteriors(); // redraws and renews the shadow map
}
setModels(readModels(() => localStorage.getItem(MODELS_KEY)));
// scenery off (very low): its kinds hidden and the exteriors untextured, whatever the switches; back as set on leaving it
st.onLevel(() => (setModels(ui.get().models), exteriors.textures(layer("textures") && st.graphics().scenery)));

const TRAFFIC_KEY = "campusfinder.traffic";
/** The Traffic setting (life/movers/cars/traffic.ts reads it): remembered. */
function setTraffic(t: Traffic) {
  ui.set({ traffic: t });
  setModels(ui.get().models);
  remember(TRAFFIC_KEY, t);
}
setTraffic(readTraffic(localStorage.getItem(TRAFFIC_KEY)));

function setExplode(v: number) {
  campus.setExplode(v);
  ui.set({ explode: v });
  props.restack();
  graph?.restack();
  walker.restack();
  walker.place();
  tags.zoom();
  st.invalidateAO();
  redraw();
}

/** Buildings whose floors are in (Built.fill), and those being fetched. */
const filled = new Set<string>(), filling = new Set<string>();
/** The exterior models are in (or failed): from then on a building with none shown fetches its floors. */
let modelsIn = false;
/** Fetch b's floors, then set them as the view is now: layers, walk-view walls, the shown floor's cut-away. */
function fillFloors(b: Built) {
  props.ensure();
  if (filling.has(b.id)) return;
  filling.add(b.id);
  b.fill().then(() => {
    filled.add(b.id);
    b.group.traverse((o) => (o.name === "wall" && (o.visible = layer("walls")), o.name === "shell" && (o.visible = layer("shells"))));
    walker.walls();
    if (!ui.get().explore) campus.showFloor(ui.get().floor);
    showExteriors();
  }, (e) => console.error(b.id, e)) // its model stays; the next change of view tries again
    .finally(() => (filling.delete(b.id), ui.get().loading === OPENING && status("")));
}
const OPENING = "Loading building…";

/** Exteriors on in the campus view, by their Settings switch; the selected building's is hidden so its floors show.
 *  renew: the shadow map even when no exterior changed (new floors in, other models toggled). */
function showExteriors(renew = true) {
  const { models, explore } = ui.get();
  // in walk view, also the one the walker is in: from inside, its model would wall them in
  const open = (code: string) => code === campus.current?.id || (cam.mode === "walk" && code === walker.walkIn) ||
    ((cam.mode === "walk" || cam.mode === "follow") && walker.near.has(code)); // a route crossing: the next building's floors too
  // an opened building keeps its model until its floors are in, so it never shows empty
  const inside = (code: string) => explore ? explore.indoor?.id === code || explore.beside === code : open(code);
  if (exteriors.show((code) => models[exteriorKind(code)] && !gone(code) && !(inside(code) && filled.has(code)))) renew = true;
  // a shown exterior is opaque and hides its building's floors: skip drawing them (most of the campus's draw calls).
  // ?dev keeps them, so a floor plan off its model pokes through and shows the misalignment
  for (const b of campus.buildings()) {
    b.group.visible = !gone(b.id) && ((dev && !explore) || !exteriors.visible(b.id));
    // floors are fetched when first shown; while the models load every building looks bare, so only an opened one counts
    if (!filled.has(b.id) && (open(b.id) || (b.group.visible && (modelsIn || dev)))) fillFloors(b);
    // hidden behind its model again: free its floors (a route keeps its buildings', for the walk)
    else if (filled.has(b.id) && !b.group.visible && !open(b.id) && explore?.opening !== b.id && explore?.next !== b.id && !inside(b.id) && !ui.get().route) filled.delete(b.id), b.unload();
  }
  props.restack();
  if (renew) renderer.shadowMap.needsUpdate = true;
  redraw();
}

function select(id: string | null, frame = true) {
  const prev = campus.current, current = campus.select(id);
  if (prev && prev !== current) tags.dropRooms(prev);
  if (current) tags.rooms(current), saveCampus(siteOf(current.id) ?? MAIN);
  showExteriors();
  ui.set({ building: current && { id: current.id, name: current.name, floors: current.floors.map((f) => ({ id: f.id, level: f.level })).reverse() } });
  showFloor(null);
  if (current && !filled.has(current.id)) status(OPENING);
  if (current && frame) {
    const { center, size } = current.entry;
    // raster floors can be larger than the footprint, so frame what is drawn
    const drawn = current.floors.map((f) => Math.max(f.region[2] - f.region[0], f.region[3] - f.region[1]) * f.x.mpp);
    look(new THREE.Vector3(center[0], current.base, center[1]), Math.max(...size, ...drawn, 60));
  }
}

async function showFloor(floorId: string | null) {
  redraw(); // for the sync changes below; the overlay redraws when it arrives
  plans.clear();
  tags.unpin();
  if (ui.get().place) ui.set({ place: null }); // goToRoom sets it again after this
  const f = campus.showFloor(floorId, cam.mode === "follow" ? walker.nearBuilt() : []); // a route crossing's next building, cut too
  const wasGround = ground.visible;
  ground.visible = !!ui.get().explore || (layer("ground") && (!f || f.order >= 1));
  if (ground.visible !== wasGround) renderer.shadowMap.needsUpdate = true;
  tags.zoom();
  graph?.count(f?.id);
  props.restack(); // props follow their floors' visibility
  st.invalidateAO();
  ui.set({ floor: f ? f.id : null });
  if (!f) return status("");
  status(`Rendering floor ${f.level}…`);
  if (await plans.draw(f)) status("");
}

// ---------- room and place search ----------

/** Map and campus places, loaded rooms and amenities search finds (search.ts). */
const search = campusSearch(campus, () => controls.target);
/** Directions: numbered rooms near the fix to start from (map/location/nearRooms.ts). */
const near = roomsNearYou(st, campus, track.state, search.ref, (at, size) => look(at, size, 1200));
/** A search's spots pinned all at once (map/places/shown.ts), until closed or a route starts. */
const shown = shownPins(st, campus, (at, size) => look(at, size, 1200), (s) => pickSpot(s));
const clearShown = () => (shown.clear(), ui.set({ shown: null }));
const pickSpot = (r: Spot) => { if ("kind" in r) return goToPoi(r); const s = campus.resolve(r); if (s) goToRoom(...s); };

function goToRoom(b: Built, f: BuiltFloor, r: Room) {
  const [label, x, z] = r;
  select(b.id, false);
  showFloor(f.id);
  ui.set({ place: search.ref(b, f, r) });
  tags.pin(r, `${b.id} ${label}`, f.group, x, 1.5, z);
  look(new THREE.Vector3(x, campus.y(f), z), 40, 1200);
}

function goToPoi(p: PoiRef) {
  const f = p.floorId ? campus.floor(p.floorId) : undefined; // an indoor place (water point) shows its floor
  select(f ? campus.buildingOf(f.id)!.id : null, false);
  if (f) showFloor(f.id);
  ui.set({ place: p });
  const y = f ? campus.y(f) : st.y(p.x, p.z);
  if (f) tags.pin(p, p.name, f.group, p.x, 1.5, p.z);
  else tags.pin(p, p.name, scene, p.x, y + 9, p.z); // high, clear of the models
  look(new THREE.Vector3(p.x, y, p.z), f ? 40 : p.kind === "residence" ? 150 : 60, 1200); // a whole building needs more room
}

/** Search and tag campus places and residences; other places (art, sports) are only searched. */
function addPlaces(places: PoiRef[]) {
  search.add(places);
  tags.places(places.filter(isPlace));
}

// ---------- routing ----------

/** Route finder, route line and readout (route/route.ts); it starts and ends the walk-through below. */
const route = router(st, campus, {
  startWalk: (nodes, m) => walker.start(nodes, m), endWalk: () => (walker.end(), follow.reset()), select, showFloor, look,
  // fillFloors' settings run first: they wait on the same promise. Then to the GPU, so the walk opens each building without a stall
  fill: (b) => (fillFloors(b), b.fill().then(() => warm.add(b.group))),
  stairs: props.stairs,
});
/** Walk-through along the route: marker, readout, minimap and walk view cut-aways (route/walkthrough/playback.ts). */
const clip = walkClip(renderer, campus, props.onKit, () => layer("shells"));
const walker = playback(st, campus, { cam, route, clip, mini: minimap(app, campus, exteriors.triangles), select, showFloor, showExteriors, prepareFloor: plans.prepare });

/** GPS on a route: the walker and the dot snap to the path; off it for a while, a new route from the user (route/walkthrough/follow.ts). */
const trackedFloor = () => { const t = track.state(); return t.kind === "indoor" ? t.floor : null; };
const follow = gpsFollow({
  walk: () => walker.current, scrub: walker.scrub, pin: gps.pin, route: (from, w) => route.resume(from, w.track.at(w.s).i), setView: (v) => cam.go(v),
  floor: trackedFloor,
});

/** Scene side of a camera mode step (see cameraModes): the drone's readout here, the route views' in playback. */
function viewChanged(from: Mode, to: Mode) {
  if (from === "explore" || to === "explore") {
    plans.showOverlay(to !== "explore");
    campus.showFloor(to === "explore" ? null : ui.get().floor);
    props.restack();
  }
  if (from === "drone" || to === "drone") {
    ui.set({ drone: to === "drone" });
    labels.domElement.classList.toggle("flying", to === "drone");
    tags.zoom();
    redraw();
  }
  walker.changed(from, to);
}

const clearPlace = () => (tags.unpin(), ui.set({ place: null }), redraw());
/** Map view: a click on a tag picks its building, room or place; on the empty map it closes the open place card, or else the building (the whole campus); ?dev shift-click fakes the GPS fix there. */
function pick(e: MouseEvent) {
  const at = dev && e.shiftKey && groundAt(e, renderer.domElement, camera, st.y);
  // shortcut: the shown floor's level is counted in its own building, even if the fix lands in another; fine for ?dev only
  const f = ui.get().floor, b = f ? campus.buildingOf(f) : undefined;
  if (at) return track.start(), gps.fake(at.x, at.z, b ? levelOf(b.floors, f!) : null); // tracker first, or it misses this fix
  if (route.pick(e)) return; // another way offered: walk it
  if (shown.click(e)) return; // a Show all pin: like picking it in search
  const { room, poi, id } = tags.hit(e);
  if (osmMap.click(e, !!(room || poi || id))) return; // the OpenStreetMap layer, when on: what it has at that spot
  if (room) return goToRoom(...room); // like picking it in the room search
  if (poi) return goToPoi(poi); // like picking it in search
  if (!id && route.closeReach()) return; // a miss closes the reach map first: the card it came from stays
  if (!id && ui.get().place && !ui.get().route) return clearPlace(); // a miss closes the card like its X: the building and floor stay
  if (id || campus.current || ui.get().place) select(id); // select(null) also drops a picked place and its pin
}

// ---------- load ----------

async function main() {
  const [{ index, layout, entries }, heights] = await Promise.all([
    campusFiles(),
    // optional: without it the campus is flat
    readBin<TerrainBin["head"]>("/bin/terrain.bin").then(decodeTerrain).catch(() => (console.warn("no terrain.bin: run scripts/fetch_terrain.py, then npm run bake"), null)),
  ]);
  st.setTerrain(heights);
  sat.setBounds(heights);
  seasonal(st); // places on the ground heights just set
  // frame the main campus only: placed buildings include far sites (Spy Hill, the observatory)
  const main = entries.filter((b) => layout.buildings[b.id].component === 0);
  const xs = main.map((b) => layout.buildings[b.id].center);
  const span = Math.max(...xs.map((c) => Math.hypot(c[0], c[1])), 200);
  const box = campusBox(xs);
  gps.setCampus(box);
  track.setCampus(box);
  st.fit(frameSites(entries, (id) => layout.buildings[id].center, span));
  redraw();
  const map = Promise.all([buildingsIn, link.first]).then(() => loadMap(st)).catch((e) => console.error("osm.bin", e)); // the map is optional: buildings load without it
  /** Search finds all it ever will (map/places/sources.ts): a link's place is picked then (camera/link.ts). */
  const found = loadSources(search, tags, addPlaces);
  loadDining(addCredits), void loadAcademic();

  let done = 0;
  const names: { id: string; name: string }[] = [];
  boot.progress(done, entries.length);
  await loadBuildings(st, plans, tags, entries, layout.buildings, (res) => {
    campus.add(res);
    if (graph) navGraph(res.id).then((g) => graph.draw(res, g), () => console.warn(res.id, "no graph"));
    scene.add(res.group);
    st.invalidateAO();
    names.push({ id: res.id, name: res.name });
  }, () => (redraw(), boot.progress(++done, entries.length)));
  ui.set({ buildings: names }); // once, not per building: every store change draws the whole overlay again
  route.reset(); // a route asked for while loading only knew the buildings in by then
  // search, tags and floors work from here: lift the loading screen once the overlay is up and the link's building, place or route is open; the map
  // and the 3D buildings come in behind it. A screenshot link (link.whole) needs them all: its screen waits for apply(). No link's blocks a slow network forever
  const cap = link.linked ? setTimeout(() => lift(), 20_000) : undefined;
  let liftedNow = () => {};
  const lifted = new Promise<void>((done) => (liftedNow = done)); // the 3D buildings show after it (exteriors.load)
  const lift = () => (liftedNow(), clearTimeout(cap), boot.done(), modelsIn || status((idle = "Loading 3D buildings…")));
  if (link.whole || document.hidden) liftedNow();
  document.addEventListener("visibilitychange", liftedNow, { once: true }); // a hidden tab draws no frame: its 3D buildings and all after them do not wait for one
  if (!link.whole) void Promise.all([overlay.catch(console.error), link.open(found).then(st.rendered)]).then(lift, lift);
  if (graph) navGraph("campus").then(graph.drawCampus, () => console.warn("no campus graph"));
  const missing = index.buildings.length - entries.length;
  tags.zoom(); // names for the buildings already in view
  if (missing) console.warn(`${missing} buildings missing from layout.json`);
  // after the floors (room search needs them); interior props load lazily when an interior opens
  await link.first.then(() => exteriors.load(map, lifted)).catch((e) => console.error("models.json", e));
  modelsIn = true;
  if (ui.get().loading === idle) ui.set({ loading: "" });
  idle = "";
  const doors = closed.load();
  built();
  showExteriors(); // buildings left without a model fetch their floors
  ui.set({ canExplore: true });
  await link.apply(found, doors);
}

bind({
  search: search.search,
  pickRoom: pickSpot,
  showAll: (q) => ui.set({ shown: { q, spots: shown.show(search.search(q, true, true) as Spot[]) } }),
  clearShown,
  route: (from, to) => (clearShown(), route.to(from, to)),
  walksTo: route.walksTo,
  ofKind: search.ofKind,
  walksFrom: route.walksFrom,
  tour: (from, stops, listed, loop) => (clearShown(), route.tour(from, stops, listed, loop)),
  here: () => {
    const p = located(), { gps } = ui.get();
    return p && gps.fixed && !gps.msg ? { kind: "here", name: "Your location", sub: "GPS", x: p.x, z: p.z, floorId: trackedFloor() ?? undefined } : null;
  },
  nearYou: near.list,
  clearNear: near.clear,
  clearRoute: route.clear,
  avoidAhead: async () => {
    const w = walker.current, was = ui.get().walk;
    if (!w || !was) return;
    await route.avoidAhead(w);
    const now = ui.get().walk;
    if (!now) return;
    if (was.live) ui.set({ walk: { ...now, live: true } }); // the new route starts where GPS had them: no wait for the next fix
    if (was.view !== "map") cam.go(was.view); // a new route drops back to the map view
  },
  setRoutePrefs: (p, pace, mode) => route.setPrefs(p, pace, mode),
  setLeaveAt: (at) => route.setLeaveAt(at),
  chooseRoute: (i) => route.choose(i),
  clearPlace,
  selectBuilding: (id) => select(id),
  setCampus: (c) => (select(null, false), goToCampus(c)),
  showFloor,
  setLayer,
  setLabels,
  setModels,
  setClock,
  setExplode,
  setDrone: (on) => cam.go(on ? "drone" : "land"),
  setExplore: (on, e) => { if (!e || explore.drop(e)) cam.go(on ? "explore" : "map"); },
  zoom: cam.zoom,
  setTopDown: top.setTopDown,
  setMapMode: (mapMode) => ui.set({ mapMode }),
  compass: top.compass,
  compassNeedle: top.setNeedle,
  setQuality: st.setQuality,
  setGraphics: st.setGraphics,
  setTraffic,
  setPlaying: walker.setPlaying,
  scrub: walker.scrub,
  nextSpeed: walker.nextSpeed,
  setView: (v) => walker.current && cam.go(v),
  locate: () => (gps.locate(), track.start()),
  imHere: (place) => (void track.here(place), gps.locate()), // the place first, for locate() to centre on; both in the tap, for the prompts
  record: track.record,
  nextBus,
  nextAnimal,
  goToPlow,
});
// the screen lifts on a drawn frame only: on a fast connection all of this is in before the ground's shaders are (stage.ts), and no frame is drawn until then
const loaded = main().then(() => (void st.rendered().then(boot.done), st.measure(), "1"), (e) => (console.error(e), boot.done(), ui.set({ error: `The campus failed to load: ${e}` }), "error"));
startOffline(loaded);
// for test runs (poll document.documentElement.dataset.ready): "1" loaded, "error" failed, once a frame shows it
// and any ?b / ?place fly-in has ended
loaded.then((r) => (r === "1" ? settled(st, cam) : st.rendered()).then(() => (document.documentElement.dataset.ready = r)));
if (dev) window.cf = devApi(st, loaded, { campus, cam, exteriors, select, showFloor, route, walker });
