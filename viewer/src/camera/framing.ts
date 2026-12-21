import { Vector3 } from "three";
import { around, CAMPUSES, MAIN, siteOf, type Campuses } from "../campus/sites.ts";
import type { Built } from "../campus/scene";
import type { Stage } from "../stage";
import { ui } from "../ui/store.ts";

const CAMPUS_KEY = "campus";

/** Frame each site on its buildings and remember which one the visitor opened; frame a building opened or closed. */
export function campusFraming({ y, camera, controls }: Stage, look: (at: Vector3, size: number, ms?: number) => void) {
  const views: Campuses = {};
  function saveCampus(c: string) {
    try {
      localStorage.setItem(CAMPUS_KEY, c);
    } catch {} // storage blocked: it works, just not remembered
    ui.set({ campus: c });
  }
  function goToCampus(c: string, ms = 1200) {
    const v = views[c];
    if (!v) return;
    saveCampus(c);
    look(new Vector3(v.x, y(v.x, v.z), v.z), Math.max(v.r, 100) * 1.4, ms);
  }
  function frameSites(entries: { id: string }[], center: (id: string) => [number, number], span: number) {
    views[MAIN] = { x: 0, z: 0, r: span };
    for (const c of CAMPUSES.slice(1)) {
      const at = entries.filter((b) => siteOf(b.id) === c).map((b) => center(b.id));
      if (at.length) views[c] = around(at);
    }
    let saved = "";
    try {
      saved = localStorage.getItem(CAMPUS_KEY) ?? "";
    } catch {} // storage blocked: the main campus
    goToCampus(views[saved] ? saved : MAIN, 0);
    return views;
  }
  // raster floors can be larger than the footprint, so frame what is drawn
  const sizeOf = ({ entry, floors }: Built) => Math.max(...entry.size, ...floors.map((f) => Math.max(f.region[2] - f.region[0], f.region[3] - f.region[1]) * f.x.mpp), 60);
  const frameBuilding = (b: Built) => look(new Vector3(b.entry.center[0], b.base, b.entry.center[1]), sizeOf(b));
  /** Closed, a building's roof fills a close view: back out until the whole building and its neighbours show, on a narrow screen too. A view from farther stays. */
  function leaveBuilding(b: Built) {
    const [x, z] = b.entry.center, size = (sizeOf(b) * 1.5) / Math.min(1, camera.aspect);
    if (camera.position.distanceTo(controls.target) < size) look(new Vector3(x, b.base, z), size, 1200);
  }
  return { saveCampus, goToCampus, frameSites, frameBuilding, leaveBuilding };
}
