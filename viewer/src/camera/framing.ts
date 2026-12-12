import { Vector3 } from "three";
import { around, CAMPUSES, MAIN, siteOf } from "../campus/sites";
import { ui } from "../ui/store";

const CAMPUS_KEY = "campus";

/** Frame each site on its buildings and remember which one the visitor opened. */
export function campusFraming(y: (x: number, z: number) => number, look: (at: Vector3, size: number, ms: number) => void) {
  const views: Record<string, { x: number; z: number; r: number }> = {};
  const saveCampus = (c: string) => (localStorage.setItem(CAMPUS_KEY, c), ui.set({ campus: c }));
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
    const saved = localStorage.getItem(CAMPUS_KEY) ?? "";
    goToCampus(views[saved] ? saved : MAIN, 0);
  }
  return { saveCampus, goToCampus, frameSites };
}
