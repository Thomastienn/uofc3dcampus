import * as THREE from "three";
import type { NavGraph } from "../../../../schema/floorplan";
import type { Built, BuiltFloor } from "../../campus/scene";
import { propMask } from "../../interior/propMeshes";
import type { walkClip } from "../../interior/walkClip";
import { buildHall } from "../hall/build";
import { FACADE, HALL_FLOOR, HALL_LEVELS, OUT, hallCut, obstacles, prism, reshape } from "../hall/plan";
import type { Point } from "../motion";
import { locationOf } from "../places";
import { decorate } from "./decor";
import { tallScene } from "./tallScene";
import type { Tall } from "./tallData";
import { navigation } from "./navigation";
import { landscape } from "./landscape";
import type { Fixture } from "./lighting";
import { shellStart } from "./partitions";

/** Keep the map selection intact. Isolate just this storey, including in buildings with overlapping mezzanines.
 *  ENG floor 01 is walked through the Engineering hall (explore/hall) instead of the plan's closed rooms 122 and 135. */
export function openFloor(b: Built, f: BuiltFloor, graph: NavGraph, clip: ReturnType<typeof walkClip>, lights: Fixture[], target?: Point, label?: string, bearing?: number, spaces: Tall[] = []) {
  const level = HALL_LEVELS[f.id], cut = level != null && f.walls ? hallCut(f.id) : null;
  // The walked copy of floor 01: the plan's walls with the hall opened. The floor itself is not touched.
  const shown: BuiltFloor = cut && f.id === HALL_FLOOR ? { ...f, ...reshape(f.walls!, shellStart(f)) } : f;
  const nav = navigation(shown, graph, cut ? obstacles(level) : undefined);
  const start = nav.land(target, label, bearing);
  const tall = tallScene(b, f, spaces);
  const lit = (l: Fixture) => (cut && f.id === HALL_FLOOR ? !cut.inside(l.x, l.z) : true) && (tall?.lit(l.x, l.z) ?? true);
  const finish = decorate(shown, graph, lights.filter(lit), cut ?? undefined, tall ?? undefined);
  const view = f.y >= 0 ? landscape(b, f, cut?.ground, tall?.pit) : null;
  const hide = [
    ...b.floors.filter((o) => o !== f).map((o) => o.group),
    ...f.group.children.filter((o) => o.name === "line" || o.name === "fill"),
  ].filter((o) => o.visible);
  for (const o of hide) o.visible = false;
  const shell = shellStart(f);
  clip.facade(f, tall ? (i) => tall.open(shell + 4 * i) : undefined);
  const hall = cut && buildHall(f.y);
  const glazing: THREE.Mesh[] = [];
  if (hall) {
    f.group.add(hall.group);
    // No window glazing along the void and the stone wall; the plan's stair and columns there give way to the hall's.
    for (const m of f.group.children) if (m instanceof THREE.Mesh && m.name !== "shell" && m.geometry === (f.group.getObjectByName("shell") as THREE.Mesh | undefined)?.geometry) {
      m.material = (m.material as THREE.Material).clone();
      Object.assign(m.material, { clippingPlanes: prism(FACADE), clipIntersection: true });
      glazing.push(m);
    }
    propMask.hide = (p, x, z) => p === f && x >= OUT[0] && x <= OUT[2] && z >= OUT[1] && z <= OUT[3];
  }
  return {
    b, f, shown, nav, start, location: locationOf(b, f, label),
    dispose() {
      clip.door([], null);
      clip.facade(undefined);
      finish.dispose();
      tall?.dispose();
      view?.dispose();
      hall?.dispose();
      for (const m of glazing) (m.material as THREE.Material).dispose();
      if (hall) propMask.hide = null;
      for (const o of hide) o.visible = true;
    },
  };
}
