// Bookable rooms on the shown floor: a tint over each one's floor that a click or tap picks, as its number tag does.
// Made for the shown floor only (ui.floor), in its group, so it follows the floor spacing and goes when the floor does.
// Each tint says the room's state for the rest of today (slots.ts roomState) from the library's times, refetched every 5 min while the floor is shown and the tab is in view.
import * as THREE from "three";
import { pixelRay } from "../camera/flat.ts";
import type { Room } from "../campus/floors";
import type { Built, BuiltFloor, CampusScene } from "../campus/scene";
import type { Stage } from "../stage";
import { ui } from "../ui/store.ts";
import { inRing, inset, loadBookable, type Bookable, type BookableRoom } from "./bookable.ts";
import { calgaryNow, fetchGrid, REFRESH, roomState, type RoomState, type Slot } from "./slots.ts";

/** m over the floor: above the plan overlay (0.12) and under the nav graph (0.3) and the room tags (0.6). */
const LIFT = 0.2;
const fill = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
// not by colour alone: free is filled with a solid outline, booked a dashed outline, closed a faint outline and no fill.
// Mid tones of the theme's success and error, readable on the light plan (not yet checked at night on High).
const LOOK: Record<RoomState | "unknown", { fill: THREE.Material; edge: THREE.LineBasicMaterial }> = {
  // until the library's times are in, or when they cannot be read
  unknown: { fill: fill(0x2f7de1, 0.22), edge: new THREE.LineBasicMaterial({ color: 0x2f7de1, transparent: true, opacity: 0.8 }) },
  free: { fill: fill(0x2e9a3c, 0.3), edge: new THREE.LineBasicMaterial({ color: 0x2e9a3c }) },
  booked: { fill: fill(0xd8463b, 0.16), edge: new THREE.LineDashedMaterial({ color: 0xd8463b, dashSize: 0.8, gapSize: 0.6 }) },
  closed: { fill: new THREE.MeshBasicMaterial({ visible: false }), edge: new THREE.LineBasicMaterial({ color: 0x6b7280, transparent: true, opacity: 0.8 }) },
};

/** m the outline sits inside the room's edge, clear of the plan's own wall line drawn on it. */
const INSET = 0.35;

/** Room r's floor as a flat mesh with its outline, in floor-group (= world x, z) coordinates. */
function tint(r: BookableRoom) {
  const [x0, z0] = r.ring[0], [xn, zn] = r.ring[r.ring.length - 1];
  const ring = x0 === xn && z0 === zn ? r.ring.slice(0, -1) : r.ring; // the bake repeats the first point at the end
  const pts = ring.map(([x, z]) => new THREE.Vector3(x, LIFT, z));
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  geo.setIndex(THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []).flat());
  const m = new THREE.Mesh(geo, LOOK.unknown.fill);
  // its own geometry, closed by a repeat (not a LineLoop) so a booked room's dashes run round its last edge too
  const line = inset(ring, INSET).map(([x, z]) => new THREE.Vector3(x, LIFT, z));
  const edge = new THREE.Line(new THREE.BufferGeometry().setFromPoints([...line, line[0]]), LOOK.unknown.edge);
  m.add(edge.computeLineDistances());
  m.userData.room = r;
  return m;
}

function paint(m: THREE.Mesh, s: RoomState | "unknown") {
  m.material = LOOK[s].fill;
  (m.children[0] as THREE.Line).material = LOOK[s].edge;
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
      paint(m, r.items.every((eid) => grids.get(items.get(eid)?.gid ?? -1) !== null) ? roomState(all, r.items, now) : "unknown");
    }
    redraw();
  }

  function show() {
    const id = ui.get().floor;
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
      void live(s);
      timer = window.setInterval(() => document.hidden || void live(s), REFRESH); // a hidden tab asks nothing
    }
    redraw();
  }
  ui.subscribe(show);
  // back in view after a refresh was skipped: read at once rather than show old times until the next one
  document.addEventListener("visibilitychange", () => !document.hidden && shown && Date.now() - readAt >= REFRESH && void live(shown));
  loadBookable().then((d) => ((data = d), show()));

  const ray = new THREE.Ray(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0)), at = new THREE.Vector3();
  return {
    /** The bookable room under a click on the shown floor, as a room tag gives it (campus/tags.ts hit); null for none. */
    hit(e: MouseEvent): [Built, BuiltFloor, Room] | null {
      if (!shown?.group.parent) return null;
      const { f, rooms } = shown, el = renderer.domElement.getBoundingClientRect();
      pixelRay(camera, ((e.clientX - el.left) / el.width) * 2 - 1, -((e.clientY - el.top) / el.height) * 2 + 1, ray);
      plane.constant = -(campus.y(f) + LIFT);
      if (!ray.intersectPlane(plane, at)) return null;
      const r = rooms.find((r) => inRing(at.x, at.z, r.ring)), room = r && f.rooms.find((x) => x[0] === r.label);
      return room ? [campus.buildingOf(f.id)!, f, room] : null;
    },
  };
}
