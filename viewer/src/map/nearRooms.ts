// "Rooms near you" for the Directions start: GPS cannot tell the room (indoor fixes are often 15–50 m off, and may fall
// between buildings), so it suggests the rooms nearest the fix on your floor as numbered pins, and the user picks the one
// whose number they can see on a door.
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { Room } from "../campus/floors";
import type { Built, BuiltFloor, CampusScene } from "../campus/scene";
import type { Stage } from "../stage";
import { ui, type RoomRef, type Spot } from "../ui/store.ts";
import type { TrackState } from "./floorTrack";
import { nearest } from "./amenities.ts";
import { position } from "./gps.ts";

const MAX_M = 60; // accuracy worse than this: the list would be close to random, so none
const SLACK_M = 15; // a room's centre can sit this far inside its walls from the door the user stands at

export type Near = [Built, BuiltFloor, Room, number];

/** Your floor in b: the one shown on the map (the user's pick wins), else the tracked one, else the ground floor (y 0). */
export function yourFloor(b: Built, shown: string | null, tracked: TrackState): BuiltFloor | undefined {
  const t = tracked.kind === "indoor" && tracked.building === b.id ? tracked.floor : null;
  return b.floors.find((f) => f.id === shown) ?? b.floors.find((f) => f.id === t)
    ?? b.floors.reduce<BuiltFloor | undefined>((a, f) => (!a || Math.abs(f.y) < Math.abs(a.y) ? f : a), undefined);
}

/** Up to n rooms, nearest first, on each building's floor whose centre is within the fix's accuracy plus slack; none past MAX_M. */
export function nearRooms(buildings: Iterable<Built>, fix: { x: number; z: number; accuracy: number },
  floorOf: (b: Built) => BuiltFloor | undefined, n = 5): Near[] {
  if (fix.accuracy > MAX_M) return [];
  const all = [...buildings].flatMap((b) => {
    const f = floorOf(b);
    return f ? f.rooms.map((r) => [b, f, r] as const) : [];
  });
  return nearest(all, [fix.x, fix.z], ([, , r]) => [r[1], r[2]], n)
    .filter(([, m]) => m <= fix.accuracy + SLACK_M).map(([[b, f, r], m]) => [b, f, r, m]);
}

/** The suggestions as Spots, with their numbered pins on the map while Directions is open. */
export function roomsNearYou(st: Stage, campus: CampusScene, track: () => TrackState, ref: (b: Built, f: BuiltFloor, r: Room) => RoomRef,
  look: (at: THREE.Vector3, size: number) => void) {
  const pins = new THREE.Group();
  st.scene.add(pins);
  const clear = () => {
    if (!pins.children.length) return;
    pins.clear();
    st.redraw();
  };
  return {
    clear,
    list(): Spot[] {
      clear();
      const p = position(), { gps, floor } = ui.get();
      if (!p || !gps.fixed || gps.msg) return []; // no fix yet, or off campus
      const hits = nearRooms(campus.buildings(), p, (b) => yourFloor(b, floor, track()));
      if (!hits.length) return [];
      const box = new THREE.Box3();
      hits.forEach(([b, f, r], i) => {
        const el = document.createElement("div");
        el.className = "tag pin";
        el.textContent = `${i + 1} · ${b.id} ${r[0]}`;
        const o = new CSS2DObject(el);
        o.position.set(r[1], campus.y(f) + 0.6, r[2]);
        box.expandByPoint(o.position);
        pins.add(o);
      });
      const size = box.getSize(new THREE.Vector3());
      look(box.getCenter(new THREE.Vector3()), Math.max(size.x, size.z) * 1.6 + 40);
      st.redraw();
      return hits.map(([b, f, r], i) => {
        const s = ref(b, f, r);
        return { ...s, note: [`Pin ${i + 1}`, s.note].filter(Boolean).join(" · ") };
      });
    },
  };
}
