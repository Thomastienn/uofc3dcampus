import "./unchanged"; // patches three before anything builds the scene
import { campusScene, type Built } from "./campus/scene";
import { campusTags } from "./campus/tags";
import { selection } from "./campus/selection/select";
import { shownBuildings } from "./campus/selection/shown";
import { underTap } from "./campus/selection/underTap";
import { floorPlans } from "./campus/plan/plans";
import { loadCampus } from "./campus/loadSequence";
import { batchWarmer } from "./campus/plan/floorBatch";
import { showCounts } from "./findings/countLayer.ts";
import { buildAhead } from "./frame/ahead";
import { framer } from "./camera/fit";
import { campusFraming } from "./camera/framing";
import { exploreView } from "./explore/explore";
import { satelliteGround } from "./map/ground/satellite";
import { pastCampus, surroundings } from "./map/ground/city/surroundings";
import { located, onLocated } from "./map/location/gps";
import { levelOf } from "./map/location/floorTrack";
import { locateTap } from "./map/location/heading";
import { locator } from "./map/location/here";
import { floorWatch } from "./map/location/floorWatch";
import { checkSensors, pauseHidden } from "./map/location/sensors";
import { roomsNearYou } from "./map/location/nearRooms";
import { FRAME_BEST, shownPins } from "./map/places/shown.ts";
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
import { constructionSites } from "./campus/years/sites";
import { playView } from "./campus/years/view";
import { mapZones } from "./campus/modes/zones";
import { propMeshes } from "./interior/propMeshes";
import { devGraph } from "./dev/navGraph";
import { groundAt } from "./dev/groundAt";
import { devLog } from "./dev/devLog";
import { devApi, settled } from "./dev/api";
import { flyTo } from "./dev/flyTo";
import { perfHud } from "./dev/perf";
import { walkClip } from "./interior/walkClip";
import { bareMap, PRESETS } from "./quality";
import { phone, stage } from "./stage";
import { startLife } from "./life/start";
import { navGraph } from "./route/graphs";
import { meet } from "./route/meet/live";
import { router } from "./route/route";
import { noteLooked, notePlace, noteTrip } from "./ui/search/recent/recent";
import { startRows } from "./route/start/suggest";
import { campusSearch } from "./search";
import { loopLine } from "./map/places/loops";
import { minimap } from "./route/walkthrough/minimap";
import { playback } from "./route/walkthrough/playback";
import { voice } from "./route/voice/voice";
import { routeViews } from "./camera/walkView";
import { viewLink } from "./camera/link";
import { bind, gpsOff, leaveWalk, spotKey, ui, walking, type Layer, type Spot, type UIState } from "./ui/store";
import { applySettings } from "./ui/settings/apply";
import { COMFORT, COMFORT_KEY, readComfort } from "./ui/settings/comfort";
import { allLabels, recall, remember } from "./ui/settings/labels";
import { LAYERS_KEY, readShown, SHOWN, shownNow, type Shown } from "./ui/settings/layers";
import { allModels } from "./ui/settings/models";
import { CLOCK, CLOCK_KEY, readClock, readTheme, THEME_KEY } from "./life/clock";
import { setClock } from "./life/hooks";
// in this order, style.css first: later rules win over earlier ones
import "./style.css";
import "./campus/tags.css";
import "./occupancy/occupancy.css";
import "./map/places/shown.css";
import "./ui/overlay.css";
import "./explore/controls/explore.css";
import { boot } from "./first/boot";
import { startOffline } from "./offline/offline";
import "./map/places/places.css";

/** ?dev in the URL: draw the navigation graph (scripts/build_graph.py) over the plans. */
const dev = new URLSearchParams(location.search).has("dev");
if (dev) devLog();

// ---------- scene ----------

const app = document.getElementById("app")!;
// the overlay (React + Astryx) is its own chunk, asked for first: it downloads while the scene below is set up, and mounts once this file has run
const overlay = import("./ui/mount").then((m) => m.mountUI(app)).catch(console.error);
/** Renderer, scene, camera, sky, lights, terrain and the render loop (stage.ts). */
// the Theme, Time of day, Season, Weather and comfort picks, before the stage and life/ first read them
ui.set({ clock: readClock(() => localStorage.getItem(CLOCK_KEY)), comfort: readComfort(recall(COMFORT_KEY)), theme: readTheme(new URLSearchParams(location.search).get("theme") ?? recall(THEME_KEY)) });
const st = stage(app);
const effects = startLife(st);
const { renderer, labels, scene, camera, controls, ground, redraw } = st;
const warm = batchWarmer(renderer, camera); // route buildings' floors to the GPU ahead of the walk
const camMoved = () => (tags.zoom(), redraw());
const views = routeViews(camera, () => walker.current!, () => walker.place(), camMoved);
/** 2D / 3D map and the compass (camera/topDown.ts). */
const top = topDown(camera, controls, labels.domElement, phone);
const explore = exploreView(st, () => ({
  campus, exteriors, clip, fill, stairs: props.stairs,
  refresh: () => { buildings.showExteriors(); tags.zoom(); st.invalidateAO(); },
}));
const cam = cameraModes(camera, controls, labels.domElement, { ...views, drone: droneView(camera, camMoved), explore },
  { pick, esc: () => (walking(ui.get()) ? leaveWalk() : walker.current && clearRoute()), changed: viewChanged, redraw, offset: top.offset });
const { look } = cam;
const framing = campusFraming(st, look), frame = framer(camera, look, top.offset);
/** URL links: ?b, ?floor, ?place, #cam, ?off, ?shot (camera/link.ts). */
const link = viewLink({ camera, controls, y: st.y, go: (e) => (frame.stop(), cam.go(e)), redraw, settled: () => settled(st, cam), openMap: top.open, dev });
ui.set({ insets: { top: boot.covers(), bottom: 0, left: 0 } }); // so the map does not shift when the overlay comes after it
/** ?dev fly-to: next bus, animal, sidewalk plow (dev/flyTo.ts). */
const { nextBus, nextAnimal, goToPlow } = flyTo(effects, look, dev);
/** GPS you-are-here dot (map/location/here.ts). */
const gps = locator({ scene, camera, groundY: st.y, redraw, look: (at, size) => look(at, size, 1200), turning: () => ui.get().headingUp && controls.enabled });
st.run((dt) => {
  warm.frame();
  walker.frame(dt);
  cam.frame(dt);
}, () => (top.project(bareMap(st.graphics())), tags.frame(), noted?.frame(), props.frame(), gps.frame(), buildings.frame(), exteriors.frame()), dev ? perfHud(renderer, redraw, st.level) : undefined);

// ---------- building geometry (baked offline by bake.ts) ----------

/** Loaded buildings, the selected one and the floor spacing (campus/scene.ts). */
const campus = campusScene(st.y);

/** Building, room and place tags and the search pin (campus/tags.ts). */
const tags = campusTags(st, campus, (e) => under(e));
occupancyLabels(st, campus);
const osmMap = osmLayer(st, (at, size) => look(at, size, 1200));
const loop = loopLine(st, (at, size) => look(at, size, 1200));
/** The shown floor's plan overlay and the raster-only floors (campus/plan/plans.ts). */
const plans = floorPlans(st);
/** Exterior models by building code (campus/exterior.ts). */
const exteriors = campusExteriors(st, () => layer("textures") && st.graphics().textures, () => buildings.showExteriors());
const under = underTap(st, campus, exteriors);
/** The route's closed tint (campus/closedLook.ts). */
const closed = closedLook(st, exteriors.tint);
mapZones(st, exteriors.triangles, campus);
const sat = satelliteGround(st, phone);
const surr = surroundings(st, loadGlb, phone ? undefined : pastCampus);
/** Interior props, instanced and restacked with their floors (interior/propMeshes.ts). */
const props = propMeshes(st, campus, (code) => exteriors.visible(code) || gone(code));
/** ?dev: the navigation graph over the plans (dev/navGraph.ts). */
const graph = dev ? devGraph(st, campus, navGraph) : null;
/** Which exteriors show, and the floors fetched for the buildings without one (campus/selection/shown.ts). */
const buildings = shownBuildings(st, campus, { exteriors, props, cam, walker: () => walker, dev });
/** A building's floors, fetched. fillFloors' settings run first: they wait on the same promise. */
const fill = (b: Built) => { if (!buildings.filled(b.id)) buildings.fillFloors(b); return b.fill(); };
/** The building, floor, room or place picked (campus/selection/select.ts). */
const { select, showFloor, goToRoom, goToPoi, pickSpot, pickBuilding, clearPlace, dropPlace, before } = selection(st, campus, { cam, framing, frame, tags, plans, props, loop, graph, buildings, walker: () => walker, search: () => search, pin: (spots) => (shown.show(spots), frame.stop()) }); // it puts its own view back
/** Walk-in floor tracking: building and floor from the entrance, elevators and stairs (map/location/floorWatch.ts). */
// Meet in the middle shows where everyone is: no building opens over it, till the user follows a route
const meeting = () => meet.get().on && !ui.get().route;
const track = floorWatch(campus, { select: (id, frame) => void (meeting() || select(id, frame)), showFloor: (id) => void (meeting() || showFloor(id)), setLevel: gps.setLevel });

// ---------- UI: the React overlay (ui/App.tsx) reads `ui` state and calls the actions bound at the end ----------

ui.set({ dev }), onYear(() => (setModels(ui.get().models), tags.year()));
constructionSites(st, campus, exteriors, tags.year);
const mapMoved = playView(st, campus, cam, frame);
const layer = (l: Layer) => ui.get().layers[l];

function setVisible(name: string, on: boolean) {
  for (const b of campus.buildings()) b.group.traverse((o) => o.name === name && (o.visible = on));
  st.invalidateAO();
  redraw();
}

function setLayer(l: Layer, on: boolean) {
  ui.set({ layers: { ...ui.get().layers, [l]: on } });
  if (l === "ground") (ground.visible = on), (renderer.shadowMap.needsUpdate = true), redraw();
  else if (l === "walls") setVisible("wall", on);
  else if (l === "shells") setVisible("shell", on), buildings.showExteriors();
  else if (l === "textures") exteriors.textures(on && st.graphics().textures), redraw();
  else if (l === "graph") setVisible("nav", on);
  else if (l === "counts") void showCounts(tags, on);
  keepShown();
}
/** Save the layers and the space between floors for next time. */
const keepShown = () => link.keep && remember(LAYERS_KEY, JSON.stringify(shownNow(ui.get().layers, ui.get().explode)));
function setShown({ layers, explode }: Shown) {
  for (const l of Object.keys(layers) as (keyof typeof layers)[]) if (layer(l) !== layers[l]) setLayer(l, layers[l]);
  if (explode !== ui.get().explode) setExplode(explode);
}

function resetSettings() {
  st.setGraphics(PRESETS.verylow); // as the saved Custom too, or Custom would bring the old mix back
  setLabels(allLabels(true)), setModels(allModels(true)), setTraffic("auto"), setClock(CLOCK), setTheme("auto"), setComfort(COMFORT), setShown(SHOWN);
}

/** The Labels, Models, Traffic and Theme settings, set as saved (ui/settings/apply.ts). */
const { setLabels, setModels, setTraffic, setTheme, setComfort } = applySettings(st, { exteriors, surr, showExteriors: buildings.showExteriors, keep: link.keep });

function setExplode(v: number) {
  campus.setExplode(v);
  ui.set({ explode: v });
  keepShown();
  props.restack();
  graph?.restack();
  walker.restack();
  walker.place();
  tags.zoom();
  st.invalidateAO();
  redraw();
}

// ---------- room and place search ----------

/** Map and campus places, loaded rooms and amenities search finds (search.ts). */
const search = campusSearch(campus, () => controls.target);
/** Directions: numbered rooms near the fix to start from (map/location/nearRooms.ts). */
const near = roomsNearYou(st, campus, track.state, search.ref, (at, size) => look(at, size, 1200));
/** A search's spots pinned all at once (map/places/shown.ts), until closed or a route starts. */
const shown = shownPins(st, campus, (at, size) => look(at, size, 1200), frame, (s) => pickSpot(s));
const clearShown = () => (shown.clear(), ui.set({ shown: null }));
/** The notes people left, on the map (notes/marks.ts), once it is up. */
let noted: ReturnType<typeof import("./notes/marks").noteMarks> | undefined;

// ---------- routing ----------

/** Route finder, route line and readout (route/route.ts); it starts and ends the walk-through below. */
const route = router(st, campus, {
  startWalk: (nodes, m) => walker.start(nodes, m), endWalk: () => (walker.end(), follow.reset()), select, showFloor, look, frame,
  fill: (b) => fill(b).then(() => warm.add(b.group)), // to the GPU, so the walk opens each building without a stall
  stairs: props.stairs,
});
/** Walk-through along the route: marker, readout, minimap and walk view cut-aways (route/walkthrough/playback.ts). */
const clip = walkClip(renderer, campus, props.onKit, () => layer("shells"));
const walker = playback(st, campus, { cam, route, clip, mini: minimap(app, campus, exteriors.triangles), select, showFloor, showExteriors: buildings.showExteriors, fill, prepareFloor: plans.prepare });

/** GPS on a route: the walker and the dot snap to the path; off it for a while, a new route from the user (route/walkthrough/follow.ts). */
const trackedFloor = () => { const t = track.state(); return t.kind === "indoor" ? t.floor : null; };
const follow = gpsFollow({
  walk: () => walker.current, scrub: walker.scrub, pin: gps.pin, route: (from, w) => route.resume(from, w.track.at(w.s).i), setView: (v) => cam.go(v),
  floor: trackedFloor,
});

// a hidden page still reads a walk's steps aloud (route/voice/) and tells a meeting where the user is (route/meet/beacon.ts)
pauseHidden(() => follow.walking() || meet.tracking());
meet.subscribe(checkSensors), onLocated(checkSensors); // a meeting or a walk can end while the page is hidden
voice.start(); // the route's steps read aloud, once asked for

/** Scene side of a camera mode step (see cameraModes): the drone's readout here, the route views' in playback. */
function viewChanged(from: Mode, to: Mode) {
  if (from === "drone" || to === "drone") {
    ui.set({ drone: to === "drone" });
    labels.domElement.classList.toggle("flying", to === "drone");
    tags.zoom();
    redraw();
  }
  walker.changed(from, to);
  // at eye level a floor is drawn whole, without the map's plan on it and its cut-away
  const eyeLevel = (m: Mode) => m === "explore" || m === "walk";
  if (eyeLevel(from) || eyeLevel(to)) {
    plans.showOverlay(!eyeLevel(to));
    campus.showFloor(eyeLevel(to) ? null : ui.get().floor, walker.open());
    props.restack();
  }
}

/** Map view: a click on a tag, or on what is drawn (campus/selection/underTap.ts), picks its building, room or place; on the empty map it closes the open place card, or else the building (the whole campus); ?dev shift-click fakes the GPS fix there. */
function pick(e: MouseEvent) {
  const at = dev && e.shiftKey && groundAt(e, renderer.domElement, camera, st.y);
  // shortcut: the shown floor's level is counted in its own building, even if the fix lands in another; fine for ?dev only
  const f = ui.get().floor, b = f ? campus.buildingOf(f) : undefined;
  if (at) return track.start(), gps.fake(at.x, at.z, b ? levelOf(b.floors, f!) : null); // tracker first, or it misses this fix
  if (route.pick(e)) return; // another way offered: walk it
  if (shown.click(e)) return; // a Show all pin: like picking it in search
  if (noted?.click(e)) return;
  const { tag, room, poi, id } = tags.hit(e);
  if (osmMap.click(e, tag)) return; // the OpenStreetMap layer, when on: what it has at that spot
  if (room) return goToRoom(...room); // like picking it in the room search
  if (poi) return goToPoi(poi); // like picking it in search
  if (!id && route.closeReach()) return; // a miss closes the reach map first: the card it came from stays
  if (!id && ui.get().place) return clearPlace(); // a miss closes the card like its X: the building and floor stay
  const tapped = id && ui.get().buildings.find((b) => b.id === id);
  if (tapped) notePlace(tapped, noteLooked);
  if (id || campus.current || ui.get().place) pickBuilding(id); // select(null) also drops a picked place and its pin
}

/** Drops the route: back to the card, the pins and the view it was asked for from. */
const clearRoute = () => (route.clear(), before.routeClosed());
/** A route was found: Recent offers it again, and its ends as starts. was: the route it was changed from. */
const noteFound = (was?: UIState["route"]) => { const r = ui.get().route; if (r?.meters !== undefined) noteTrip(r, was); };
bind({
  search: search.search,
  find: search.find,
  guess: search.guess,
  closest: search.closest,
  pickRoom: pickSpot,
  showAll: (q, guess) => ui.set({ shown: { q, guess, spots: shown.show(search.closest(q, true, true) as Spot[]) } }),
  showOpen: (open) => { const s = ui.get().shown; if (s) shown.show(open ?? s.spots, s.best ? FRAME_BEST : undefined), ui.set({ shown: { ...s, open: open ?? undefined } }); },
  showBest: (spots) => {
    const s = ui.get().shown, among = (of: Spot[]) => { const keys = new Set(of.map(spotKey)); return spots.filter((x) => keys.has(spotKey(x))); };
    if (!s) return;
    const all = among(s.spots), open = s.open && among(s.open);
    shown.show(open ?? all, FRAME_BEST);
    ui.set({ shown: { ...s, spots: all, open, best: true } });
  },
  clearShown,
  readyRoutes: route.ready,
  route: (from, to) => (before.route(), clearShown(), route.to(from, to).then(() => noteFound())),
  starts: startRows(campus, search),
  ends: route.ends,
  walksTo: route.walksTo,
  walkBetween: route.walkBetween,
  sheet: (to, stepFree) => buildings.hold(() => route.sheet(to, stepFree, exteriors.triangles)),
  ofKind: search.ofKind,
  walksFrom: route.walksFrom,
  detours: route.detours,
  tour: (from, stops, listed, loop) => { const was = ui.get().route; before.route(), clearShown(); return route.tour(from, stops, listed, loop).then(() => noteFound(was)); },
  here: () => {
    const p = located(), { gps } = ui.get();
    return p && gps.fixed && !gps.msg ? { kind: "here", name: "Your location", sub: "GPS", x: p.x, z: p.z, floorId: trackedFloor() ?? undefined } : null;
  },
  standAt: route.standAt,
  nearYou: near.list,
  clearNear: near.clear,
  clearRoute,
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
  goRound: route.goRound,
  setLeaveAt: (at) => route.setLeaveAt(at),
  chooseRoute: (i) => route.choose(i),
  clearPlace,
  dropPlace,
  clearMap: () => (before.forget(), dropPlace(), clearShown(), campus.current && select(null)),
  selectBuilding: pickBuilding,
  setCampus: (c) => (select(null, false), framing.goToCampus(c)),
  showFloor,
  setLayer,
  setLabels,
  setModels,
  setClock,
  setTheme,
  setComfort,
  resetSettings,
  setExplode,
  setDrone: (on) => cam.go(on ? "drone" : "land"),
  setExplore: (on, e) => { if (!e || explore.drop(e)) cam.go(on ? "explore" : "map"); },
  zoom: (inward) => (mapMoved(), cam.zoom(inward)),
  setTopDown: top.setTopDown,
  setMapMode: (mapMode) => ui.set({ mapMode }),
  compass: top.compass,
  turnWithPhone: (on) => (on ? top.withPhone() : top.compass()),
  compassNeedle: top.setNeedle,
  setQuality: st.setQuality,
  setGraphics: st.setGraphics,
  setTraffic,
  setPlaying: walker.setPlaying,
  scrub: walker.scrub,
  nextSpeed: walker.nextSpeed,
  setView: (v) => walker.current && cam.go(v),
  locate: () => {
    const next = locateTap(controls.enabled && gps.centred(controls.target), ui.get().headingUp);
    if (next !== "centre") return next === "turn" ? top.withPhone() : top.compass();
    gps.locate();
    track.start();
  },
  locateOff: () => {
    if (ui.get().headingUp) top.compass();
    if (meet.tracking()) meet.stop(); // or the others would see them stand where they were
    gps.off();
    track.stop();
    follow.reset();
    gpsOff();
  },
  findMe: () => (gps.locate(false), track.start()),
  imHere: (place) => (void track.here(place), gps.locate()), // the place first, for locate() to centre on; both in the tap, for the prompts
  record: track.record,
  nextBus,
  nextAnimal,
  goToPlow,
});
setShown(readShown(recall(LAYERS_KEY)));
// the screen lifts on a drawn frame only: on a fast connection all of this is in before the ground's shaders are (stage.ts), and no frame is drawn until then
const loaded = loadCampus(st, campus, {
  link, frameSites: framing.frameSites, sat, gps, track, search, tags, plans, graph, route, exteriors, buildings, closed,
}).then(() => overlay).then(() => (void st.rendered().then(boot.done), st.measure(), "1"), (e) => (console.error(e), boot.done(), ui.set({ error: `The campus failed to load: ${e}` }), "error"));
startOffline(loaded, link.camNow);
void loaded.then(() => import("./notes/marks")).then((m) => (noted = m.noteMarks(st, campus, tags)), (e) => console.warn("no notes on the map", e));
void loaded.then(() => import("./events/around")).then((m) => m.readWeek()).catch((e) => console.warn("no events count", e));
// Cloudflare Web Analytics: visits, browser, OS, referrer (no cookies). Once the map shows: its script held a phone's first view back by up to 0.3 s
void boot.gone.then(() => {
  const beacon = Object.assign(document.createElement("script"), { type: "module", src: "https://static.cloudflareinsights.com/beacon.min.js" });
  beacon.dataset.cfBeacon = '{"token": "89bc353f6e16496cb2a46ef66e2d03b1"}'; // gitleaks:allow public beacon token, shipped in the page
  document.head.append(beacon);
});
void boot.gone.then(() => buildAhead(st));
// for test runs (poll document.documentElement.dataset.ready): "1" loaded, "error" failed, once a frame shows it
// and any ?b / ?place fly-in has ended
loaded.then((r) => (r === "1" ? settled(st, cam) : st.rendered()).then(() => boot.gone).then(() => (document.documentElement.dataset.ready = r)));
if (dev) window.cf = devApi(st, loaded, { campus, cam, exteriors, select, showFloor, route, walker });
