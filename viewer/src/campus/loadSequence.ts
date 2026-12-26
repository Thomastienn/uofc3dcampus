// The load, in order: terrain, buildings, then the map, the 3D models and what search finds; and when the loading screen lifts.
import { spotsWhenAsked } from "../findings/countLayer.ts";
import { readBin } from "../bin";
import { boot } from "../boot";
import type { campusFraming } from "../camera/framing";
import type { viewLink } from "../camera/link";
import type { devGraph } from "../dev/navGraph";
import { built } from "../life/hooks";
import { seasonal } from "../life/seasonal";
import { loadMap } from "../map/ground/fills/load";
import type { satelliteGround } from "../map/ground/satellite";
import { decodeTerrain, type TerrainBin } from "../map/ground/terrain";
import type { floorWatch } from "../map/location/floorWatch";
import { campusBox } from "../map/location/gps";
import type { locator } from "../map/location/here";
import { isPlace } from "../map/places/places";
import { loadSources } from "../map/places/sources";
import { navGraph } from "../route/graphs";
import type { router } from "../route/route";
import type { campusSearch } from "../search";
import type { Stage } from "../stage";
import { addCredits, ui, type PoiRef } from "../ui/store";
import type { closedLook } from "./closedLook";
import type { campusExteriors } from "./exterior";
import { loadAcademic, loadDining, loadNotices, loadRoomFacts } from "./facts/facts";
import { buildingsIn, campusFiles, loadBuildings } from "./load";
import type { Plans } from "./plan/plans";
import type { CampusScene } from "./scene";
import type { ShownBuildings } from "./selection/shown";
import type { Tags } from "./tags";

/** Progress text while a floor plan renders; "" hides it, back to `idle`: what still loads behind the lifted loading screen. */
let idle = "";
export const status = (loading: string) => ui.set({ loading: loading || idle });

interface Deps {
  /** The React overlay is mounted. */
  overlay: Promise<unknown>;
  link: ReturnType<typeof viewLink>;
  frameSites: ReturnType<typeof campusFraming>["frameSites"];
  sat: ReturnType<typeof satelliteGround>;
  gps: ReturnType<typeof locator>;
  track: ReturnType<typeof floorWatch>;
  search: ReturnType<typeof campusSearch>;
  tags: Tags;
  plans: Plans;
  graph: ReturnType<typeof devGraph> | null;
  route: ReturnType<typeof router>;
  exteriors: ReturnType<typeof campusExteriors>;
  buildings: ShownBuildings;
  closed: ReturnType<typeof closedLook>;
}

export async function loadCampus(st: Stage, campus: CampusScene, { overlay, link, frameSites, sat, gps, track, search, tags, plans, graph, route, exteriors, buildings, closed }: Deps) {
  const { scene, redraw } = st;
  /** Search and tag campus places and residences; other places (art, sports) are only searched. */
  function addPlaces(places: PoiRef[]) {
    search.add(places);
    tags.places(places.filter(isPlace));
  }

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
  const map = Promise.all([buildingsIn, link.first]).then(() => loadMap(st, heights)).catch((e) => console.error("ground.bin", e)); // the map is optional: buildings load without it
  /** Search finds all it ever will (map/places/sources.ts): a link's place is picked then (camera/link.ts). */
  const found = Promise.all([loadSources(search, tags, addPlaces), spotsWhenAsked(search.setSpots)]);
  void loadRoomFacts().then((f) => f && (search.setRooms(f.rooms), ui.set({})));
  loadDining(addCredits), void loadAcademic(), void loadNotices();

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
  const lift = () => (liftedNow(), clearTimeout(cap), boot.done(), buildings.modelsIn || status((idle = "Loading 3D buildings…")));
  if (link.whole || document.hidden) liftedNow();
  document.addEventListener("visibilitychange", liftedNow, { once: true }); // a hidden tab draws no frame: its 3D buildings and all after them do not wait for one
  if (!link.whole) void Promise.all([overlay.catch(console.error), link.open(found).then(st.rendered)]).then(lift, lift);
  if (graph) navGraph("campus").then(graph.drawCampus, () => console.warn("no campus graph"));
  const missing = index.buildings.length - entries.length;
  tags.zoom(); // names for the buildings already in view
  if (missing) console.warn(`${missing} buildings missing from layout.json`);
  // after the floors (room search needs them); interior props load lazily when an interior opens
  await link.first.then(() => exteriors.load(map, lifted)).catch((e) => console.error("models.json", e));
  buildings.modelsDone();
  if (ui.get().loading === idle) ui.set({ loading: "" });
  idle = "";
  const doors = closed.load();
  built();
  buildings.showExteriors(); // buildings left without a model fetch their floors
  ui.set({ canExplore: true });
  await link.apply(found, doors);
}
