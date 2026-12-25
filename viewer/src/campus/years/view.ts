// While the past years play (play.ts) the map shows the middle of campus, where nearly every building rises. Back at today, a map
// nobody moved meanwhile returns to where it was.
import { Vector3 } from "three";
import type { cameraModes } from "../../camera/cameraModes";
import type { framer } from "../../camera/fit";
import type { Stage } from "../../stage";
import { ui } from "../../ui/store";
import type { CampusScene } from "../scene";
import { THIS_YEAR } from "./past";
import { play } from "./play";
import { stood } from "./years";

/** What is framed: the buildings this near the middle of campus, m, and on a screen higher than wide. Nearly all the others stand just round them; framed on every one, up to 1 km out, a phone showed only dots. */
const CORE_M = 280, TALL_M = 235;

export function playView({ camera, controls }: Stage, campus: CampusScene, cam: ReturnType<typeof cameraModes>, frame: ReturnType<typeof framer>) {
  /** Where the map was, until it is moved. on: from the first play until today is back, so the view is set once. */
  let was: [at: Vector3, target: Vector3] | null = null, on = false;
  const moved = () => void (was = null);
  controls.addEventListener("start", moved);
  const changed = () => {
    const { year, facts, buildings, route, explore, building, place } = ui.get(), { status } = play.get();
    if (status === "playing" && !on) {
      on = true;
      was = [camera.position.clone(), controls.target.clone()];
      const spots = [...campus.buildings()].filter((b) => stood(b.id, THIS_YEAR, facts, buildings)).map(({ entry: { center: [x, z] }, base }) => new Vector3(x, base, z));
      frame(spots.filter((p) => Math.hypot(p.x, p.z) < (innerHeight > innerWidth ? TALL_M : CORE_M)), () => play.get().status === "playing");
    } else if (year === null && status === "off" && on) {
      on = false;
      if (was && !route && !explore && !building && !place) cam.fly(...was, 1200);
      was = null;
    }
  };
  play.subscribe(changed);
  ui.subscribe(changed);
  /** Call as the user moves the map by a button, which the controls do not see. */
  return moved;
}
