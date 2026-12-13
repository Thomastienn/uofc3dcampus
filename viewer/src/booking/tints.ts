// Bookable rooms on the shown floor: a see-through block over each one that a click or tap picks, as its number tag does.
// Made for the shown floor only (ui.floor), in its group, so it follows the floor spacing and goes when the floor does.
// Each tint says the room's state for the rest of today (slots.ts roomState) from the library's times, refetched every 5 min while the floor is shown and the tab is in view.
import * as THREE from "three";
import { pixelRay } from "../camera/flat.ts";
import { WALL_H } from "../campus/building.ts";
import type { Room } from "../campus/floors";
import type { Built, BuiltFloor, CampusScene } from "../campus/scene";
import type { Stage } from "../stage";
import { ui } from "../ui/store.ts";
import { inset,loadBookable, type Bookable, type BookableRoom } from "./bookable.ts";
import { calgaryNow, fetchGrid, REFRESH, roomState, type RoomState, type Slot } from "./slots.ts";

/** m, a block's height: over the room walls, so its lid and rim clear them. */
const TOP = WALL_H + 0.4;
/** The same in walk view: just over the plan overlay (0.12). */
const LOW = 0.2;
const paint = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const look = (color: number, dark: number, fill: number, side: number) => ({ fill: paint(color, fill), rim: paint(dark, 0.9), side: paint(dark, side) });
// As the map modes' zones (campus/modes/zones.ts): a filled area with a wide darker rim, as a GL line is 1 px at any zoom.
// Not by colour alone: free is filled, booked is a rim with next to no fill. Mid tones of the theme's success and error.
const LOOK: Record<RoomState | "unknown", ReturnType<typeof look>> = {
  // until the library's times are in, or when they cannot be read
  unknown: look(0x2f7de1, 0x1f5fb8, 0.35, 0.45),
  free: look(0x2e9a3c, 0x1f7a2c, 0.4, 0.5),
  booked: look(0xd8463b, 0xd8463b, 0.08, 0.2),
  // no hour left today, but the days after can be booked: as plain to see as the rest (gray is lost among the plan's walls)
  closed: look(0x8b5cf6, 0x6d3fd6, 0.4, 0.5),
};

/** m the rim reaches inside and outside the room's edge. */
const RIM_IN = 0.35, RIM_OUT = 0.25;

type Ring = BookableRoom["ring"];
/** The quads between two rings of as many corners, a at height ya and b at yb. */
function strip(a: Ring, ya: number, b: Ring, yb: number) {
  const n = a.length, geo = new THREE.BufferGeometry().setFromPoints([...a.map(([x, z]) => new THREE.Vector3(x, ya, z)), ...b.map(([x, z]) => new THREE.Vector3(x, yb, z))]);
  return geo.setIndex(a.flatMap((_, i) => [i, (i + 1) % n, n + i, (i + 1) % n, n + ((i + 1) % n), n + i]));
}

/** Room r as a see-through block: a lid with a rim along its edge, and sides; in floor-group (= world x, z) coordinates. */
function tint(r: BookableRoom) {
  const [x0, z0] = r.ring[0], [xn, zn] = r.ring[r.ring.length - 1];
  const ring = x0 === xn && z0 === zn ? r.ring.slice(0, -1) : r.ring; // the bake repeats the first point at the end
  const geo = new THREE.BufferGeometry().setFromPoints(ring.map(([x, z]) => new THREE.Vector3(x, TOP, z)));
  geo.setIndex(THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []).flat());
  const m = new THREE.Mesh(geo), out = inset(ring, -RIM_OUT);
  // the sides stand at the rim's outer edge, off the walls, which are drawn on the ring itself
  m.add(new THREE.Mesh(strip(inset(ring, RIM_IN), TOP, out, TOP)), new THREE.Mesh(strip(out, 0, out, TOP)));
  m.userData.room = r;
  setLook(m, "unknown");
  return m;
}

function setLook(m: THREE.Mesh, s: RoomState | "unknown") {
  const [rim, side] = m.children as THREE.Mesh[];
  m.material = LOOK[s].fill;
  rim.material = LOOK[s].rim;
  side.material = LOOK[s].side;
}

export function bookableTints({ camera, renderer, redraw }: Stage, campus: CampusScene) {
  let data: Bookable | null = null, shown: { f: BuiltFloor; rooms: BookableRoom[]; group: THREE.Group } | null = null;
  let last = "", timer = 0, readAt = 0;

  /** Today's times of every group with a room on the shown floor, painted on its rooms; a group that fails stays unknown.
   *  Read as the room panel reads them (the week), so both share one cached answer. */
  async function live(s: NonNullable<typeof shown>) {
    readAt = Date.now();
    const items = new Map(data!.items.map((i) => [i.eid, i]));
    const gids = new Map(s.rooms.flatMap((r) => r.items.map((eid) => items.get(eid)).filter((i) => !!i).map((i) => [i.gid, i.lid])));
    const today = calgaryNow().slice(0, 10), grids = new Map<number, Slot[] | null>();
    await Promise.all([...gids].map(([gid, lid]) => fetchGrid(lid, gid, today, 7).then((g) => grids.set(gid, g), () => grids.set(gid, null))));
    if (shown !== s) return;
    const all = [...grids.values()].flatMap((g) => g ?? []), now = calgaryNow();
    for (const m of s.group.children as THREE.Mesh[]) {
      const r = m.userData.room as BookableRoom;
      setLook(m, r.items.every((eid) => grids.get(items.get(eid)?.gid ?? -1) !== null) ? roomState(all, r.items, now) : "unknown");
    }
    redraw();
  }

  /** Blocks at their height on the map; low on the floor in walk view, where a lid would be at eye level. */
  function stand() {
    if (shown) shown.group.scale.y = ui.get().walk?.view === "walk" ? LOW / TOP : 1;
  }

  function show() {
    const id = ui.get().explore ? null : ui.get().floor; // Explore shows the rooms as they are
    stand();
    if (shown?.f.id === id && shown.group.parent) return;
    const f = id ? campus.floor(id) : undefined;
    // ui updates often: redraw only when the floor, its loading or the data changed (a floor still loading is retried)
    const key = `${id} ${!!f} ${!!data}`;
    if (!shown && key === last) return;
    last = key;
    if (shown) shown.group.removeFromParent(), shown.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    shown = null;
    clearInterval(timer);
    const rooms = data?.rooms.filter((r) => r.f === id) ?? [];
    if (f && rooms.length) {
      const group = new THREE.Group();
      group.name = "bookable"; // not "fill" or "line": showFloor hides those of the shown floor
      for (const r of rooms) group.add(tint(r));
      f.group.add(group);
      const s = (shown = { f, rooms, group });
      stand();
      void live(s);
      timer = window.setInterval(() => document.hidden || void live(s), REFRESH); // a hidden tab asks nothing
    }
    redraw();
  }
  ui.subscribe(show);
  // back in view after a refresh was skipped: read at once rather than show old times until the next one
  document.addEventListener("visibilitychange", () => !document.hidden && shown && Date.now() - readAt >= REFRESH && void live(shown));
  loadBookable().then((d) => ((data = d), show()));

  const caster = new THREE.Raycaster();
  return {
    /** The bookable room under a click on the shown floor, as a room tag gives it (campus/tags.ts hit); null for none. */
    hit(e: MouseEvent): [Built, BuiltFloor, Room] | null {
      if (!shown?.group.parent) return null;
      const { f, group } = shown, el = renderer.domElement.getBoundingClientRect();
      pixelRay(camera, ((e.clientX - el.left) / el.width) * 2 - 1, -((e.clientY - el.top) / el.height) * 2 + 1, caster.ray);
      const o = caster.intersectObject(group)[0]?.object; // a block's lid, or its rim or side (the lid's children)
      const r = (o?.userData.room ?? o?.parent?.userData.room) as BookableRoom | undefined, room = r && f.rooms.find((x) => x[0] === r.label);
      return room ? [campus.buildingOf(f.id)!, f, room] : null;
    },
  };
}
