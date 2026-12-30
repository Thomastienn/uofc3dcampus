// The load, in order: the first view (the main campus's ground and the plain city), beside it the buildings' floors and what search finds, then
// the rest of the map and the 3D models; and when the loading screen lifts.
import { spotsWhenAsked } from "../findings/countLayer.ts";
import type { campusFraming } from "../camera/framing";
import type { viewLink } from "../camera/link";
import type { devGraph } from "../dev/navGraph";
import { boot } from "../first/boot";
import { unpacked } from "../first/unpacked";
import { built } from "../life/hooks";
import { loadMap } from "../map/ground/fills/load";
import type { satelliteGround } from "../map/ground/satellite";
import type { floorWatch } from "../map/location/floorWatch";
import { campusBox } from "../map/location/gps";
import type { locator } from "../map/location/here";
import { isPlace } from "../map/places/places";
import { loadSources } from "../map/places/sources";
import { plainCity } from "../quality";
import { navGraph } from "../route/graphs";
import type { router } from "../route/route";
import type { campusSearch } from "../search";
import type { Stage } from "../stage";
import { loadWording } from "../map/places/query/load.ts";
import { whenSearched } from "../ui/search/used.ts";
import { addCredits, ui, type PoiRef } from "../ui/store";
import type { closedLook } from "./closedLook";
import type { campusExteriors } from "./exterior";
import { loadAcademic, loadDining, loadNotices, loadRoomFacts } from "./facts/facts";
import { campusFiles, loadBuildings } from "./load";
import type { Plans } from "./plan/plans";
import type { CampusScene } from "./scene";
import type { ShownBuildings } from "./selection/shown";
import type { Tags } from "./tags";

/** Progress text while a floor plan renders; "" hides it, back to `idle`: what still loads behind the lifted loading screen. */
let idle = "";
export const status = (loading: string) => ui.set({ loading: loading || idle });

interface Deps {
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

export async function loadCampus(st: Stage, campus: CampusScene, { link, frameSites, sat, gps, track, search, tags, plans, graph, route, exteriors, buildings, closed }: Deps) {
  const { scene, redraw } = st;
  /** Search and tag campus places and residences; other places (art, sports) are only searched. */
  function addPlaces(places: PoiRef[]) {
    search.add(places);
    tags.places(places.filter(isPlace));
  }

  const [{ index, layout, entries }, land] = await Promise.all([
    campusFiles(),
    // optional: without it the campus is flat
    unpacked("terrain").catch((e) => (console.warn("no terrain.bin: run scripts/fetch_terrain.py, then npm run bake", e), null)),
  ]);
  st.setTerrain(land);
  sat.setBounds(land?.heights);
  // frame the main campus only: placed buildings include far sites (Spy Hill, the observatory)
  const main = entries.filter((b) => layout.buildings[b.id].component === 0);
  const xs = main.map((b) => layout.buildings[b.id].center);
  const span = Math.max(...xs.map((c) => Math.hypot(c[0], c[1])), 200);
  const box = campusBox(xs);
  gps.setCampus(box);
  track.setCampus(box);
  st.fit(frameSites(entries, (id) => layout.buildings[id].center, span));
  link.camBack();
  redraw();
  let liftedNow = () => {};
  const lifted = new Promise<void>((done) => (liftedNow = done));
  if (link.whole || document.hidden) liftedNow();
  document.addEventListener("visibilitychange", liftedNow, { once: true }); // a hidden tab draws no frame: what comes after the first view does not wait for one
  /** What the first view does without comes after it, so that it has the line to itself. The 3D models' shaders too: building them takes an Intel GPU 1.1 s. */
  const later = Promise.all([lifted, link.first]), map = loadMap(st, later), models = exteriors.load(map.all, later);

  /** Search finds all it ever will (map/places/sources.ts): a link's place is picked then (camera/link.ts). */
  const found = Promise.all([loadSources(search, tags, addPlaces), spotsWhenAsked(search.setSpots)]);
  whenSearched(() => void loadWording(search.setNeeds)); // a link never takes a guess, so none waits for these
  void loadRoomFacts().then((f) => f && (search.setRooms(f.rooms), ui.set({})));
  loadDining(addCredits), void loadAcademic(), void loadNotices();

  const names: { id: string; name: string }[] = [];
  /** Search, tags and floors work: the buildings are in, their floors' geometry aside. */
  const inside = loadBuildings(st, plans, tags, entries, layout.buildings, (res) => {
    campus.add(res);
    if (graph) navGraph(res.id).then((g) => graph.draw(res, g), () => console.warn(res.id, "no graph"));
    scene.add(res.group);
    st.invalidateAO();
    names.push({ id: res.id, name: res.name });
  }, redraw).then(() => {
    ui.set({ buildings: names }); // once, not per building: every store change draws the whole overlay again
    const allFound = () => ui.set({ allFound: true });
    found.then(allFound, allFound);
    route.reset(); // a route asked for while loading only knew the buildings in by then
  });

  // The loading screen lifts on the first view, drawn, with the link's building, place or route open. A screenshot link (link.whole) needs the
  // whole campus: its screen waits for apply() (main.ts)
  const waits: Promise<unknown>[] = [map.near, models.plain, ...(link.whole ? [inside, map.all, models.whole] : link.linked ? [inside.then(() => link.open(found))] : [])];
  let done = 1; // the lists and the land are in
  const step = () => boot.progress(done++, waits.length + 1);
  step();
  for (const w of waits) w.then(step, () => {});
  let off = () => {}, more = !plainCity(st.graphics());
  /** Or it lifts on this: no link's blocks a slow network forever, and the picture is not of what the user opens from the search meanwhile. */
  const sooner = new Promise<void>((now) => link.linked ? setTimeout(now, 20_000) : (off = ui.subscribe(() => {
    const { building, place, route } = ui.get();
    if (building || place || route) now();
  })));
  const lift = () => (off(), liftedNow(), boot.done(), more && status((idle = "Loading 3D buildings…")));
  void Promise.race([sooner, ...(link.whole ? [] : [Promise.all(waits)])]).then(st.rendered).then(lift, lift);

  if (graph) navGraph("campus").then(graph.drawCampus, () => console.warn("no campus graph"));
  const missing = index.buildings.length - entries.length;
  if (missing) console.warn(`${missing} buildings missing from layout.json`);
  await inside;
  tags.zoom(); // names for the buildings already in view
  await models.plain.catch((e) => console.error("no plain city", e));
  buildings.modelsDone();
  buildings.showExteriors(); // buildings without a model fetch their floors
  await models.whole.catch(() => {}); // failed for the same reason
  more = false;
  if (ui.get().loading === idle) ui.set({ loading: "" });
  idle = "";
  closed.load();
  built();
  ui.set({ canExplore: true });
  await link.apply(found);
}
