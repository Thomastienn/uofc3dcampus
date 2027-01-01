// The building, floor, room or place picked, and the view of it: its floors, tags, plan and camera.
import * as THREE from "three";
import type { cameraModes } from "../../camera/cameraModes";
import { STEEP, type framer } from "../../camera/fit.ts";
import type { campusFraming } from "../../camera/framing";
import type { devGraph } from "../../dev/navGraph";
import type { propMeshes } from "../../interior/propMeshes";
import type { loopLine } from "../../map/places/loops";
import { navGraph } from "../../route/graphs";
import type { playback } from "../../route/walkthrough/playback";
import type { campusSearch } from "../../search";
import type { Stage } from "../../stage";
import { ui, type PoiRef, type Spot } from "../../ui/store";
import type { Room } from "../floors";
import { status } from "../loadSequence";
import type { Plans } from "../plan/plans";
import type { Built, BuiltFloor, CampusScene } from "../scene";
import { MAIN, siteOf } from "../sites";
import type { Tags } from "../tags";
import { mapBefore } from "./before";
import { OPENING, type ShownBuildings } from "./shown";

/** m of the map shown around a picked place outdoors that is larger than most, for all of it to be in view with what is beside it. */
const ACROSS: Partial<Record<PoiRef["kind"], number>> = { residence: 150, sport: 200, station: 200, closed: 200, lot: 400 };

interface Deps {
  cam: ReturnType<typeof cameraModes>;
  framing: ReturnType<typeof campusFraming>;
  frame: ReturnType<typeof framer>;
  tags: Tags;
  plans: Plans;
  props: ReturnType<typeof propMeshes>;
  loop: ReturnType<typeof loopLine>;
  graph: ReturnType<typeof devGraph> | null;
  buildings: ShownBuildings;
  /** Made after this: both need select or what it needs. */
  walker: () => ReturnType<typeof playback>;
  search: () => ReturnType<typeof campusSearch>;
  /** Pins a search's spots (map/places/shown.ts). */
  pin: (spots: Spot[]) => void;
}

export function selection(st: Stage, campus: CampusScene, { cam, framing, frame, tags, plans, props, loop, graph, buildings, walker, search, pin }: Deps) {
  const { renderer, scene, ground, redraw } = st;
  const { look } = cam;

  function select(id: string | null, frame = true) {
    const prev = campus.current, current = campus.select(id);
    if (prev && prev !== current) tags.dropRooms(prev);
    if (current) tags.rooms(current), framing.saveCampus(siteOf(current.id) ?? MAIN);
    buildings.showExteriors();
    ui.set({ building: current && { id: current.id, name: current.name, floors: current.floors.map((f) => ({ id: f.id, level: f.level, guessedStairs: f.guessedStairs, credits: f.credits })).reverse() } });
    showFloor(null);
    if (current && !buildings.filled(current.id)) status(OPENING);
    if (!frame) return;
    if (current) framing.frameBuilding(current);
    else if (prev) framing.leaveBuilding(prev);
  }

  async function showFloor(floorId: string | null) {
    redraw(); // for the sync changes below; the overlay redraws when it arrives
    plans.clear();
    tags.unpin();
    if (ui.get().place) ui.set({ place: null }); // goToRoom sets it again after this
    const f = campus.showFloor(floorId, walker().open()); // a route's other buildings, cut too
    const wasGround = ground.visible;
    ground.visible = !!ui.get().explore || (ui.get().layers.ground && (!f || f.order >= 1));
    if (ground.visible !== wasGround) renderer.shadowMap.needsUpdate = true;
    tags.zoom();
    graph?.count(f?.id);
    props.restack(); // props follow their floors' visibility
    st.invalidateAO();
    ui.set({ floor: f ? f.id : null });
    if (!f) return status("");
    navGraph(campus.current!.id).then((g) => tags.signs(f, g), () => {}); // no graph: they keep their numbers
    if (!f.raster) return void (ui.get().loading === OPENING || status("")); // the building's own fetch ends that one (shown.ts)
    status(`Rendering floor ${f.level}…`);
    try {
      if (await plans.draw(f)) status("");
    } catch (e) {
      console.error(f.id, e);
      status("");
      ui.set({ error: `The plan of floor ${f.level} did not load. Turn the floor off and on again to retry.` });
      setTimeout(() => ui.set({ error: "" }), 10_000);
    }
  }

  function goToRoom(b: Built, f: BuiltFloor, r: Room) {
    const [label, x, z] = r, picked = before.place();
    select(b.id, false);
    showFloor(f.id);
    ui.set({ place: search().ref(b, f, r) });
    picked();
    tags.pin(r, `${b.id} ${label}`, f.group, x, 1.5, z);
    const { place } = ui.get();
    frame([new THREE.Vector3(x, campus.y(f), z)], () => ui.get().place === place, STEEP);
  }

  function goToPoi(p: PoiRef) {
    const f = p.floorId ? campus.floor(p.floorId) : undefined; // an indoor place (water point) shows its floor
    const picked = before.place();
    select(f ? campus.buildingOf(f.id)!.id : null, false);
    if (f) showFloor(f.id);
    ui.set({ place: { ...p } }); // a new one each time, as a room's: picked again from a card over it, the card gives way
    picked();
    const y = f ? campus.y(f) : st.y(p.x, p.z);
    if (f) tags.pin(p, p.name, f.group, p.x, 1.5, p.z);
    else tags.pin(p, p.name, scene, p.x, y + 9, p.z); // high, clear of the models
    if (!loop.frame(p)) look(new THREE.Vector3(p.x, y, p.z), f ? 40 : ACROSS[p.kind] ?? 60, 1200);
  }

  const pickSpot = (r: Spot) => { if ("kind" in r) return goToPoi(r); const s = campus.resolve(r); if (s) goToRoom(...s); };
  const dropPlace = () => (tags.unpin(), ui.set({ place: null }), redraw());
  const before = mapBefore({ cam, select, showFloor, pickSpot, pin });

  return {
    select, showFloor, goToRoom, goToPoi, pickSpot, before, dropPlace,
    clearPlace: () => void (before.closePlace() || dropPlace()),
    /** A building the user picks: with a route on, closing that leaves it open. */
    pickBuilding: (id: string | null) => (id && ui.get().route && before.forget(), select(id)),
  };
}
