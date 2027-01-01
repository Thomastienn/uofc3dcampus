// Keeps lighting/around.ts's picture of the campus from above as the campus is: drawn again once it has stopped changing, lit anew when the sun moves.
import type * as THREE from "three";
import { around } from "../../lighting/around.ts";
import type { Stage } from "../../stage.ts";
import { ui } from "../../ui/store.ts";
import { onBuilt, onClock, onDressed, onWeather } from "../hooks.ts";
import { u } from "./grade.ts";
import { mirrorU } from "./windows/mirror.ts";

/** ms without a change before it is drawn: models come one by one while the map loads. */
const SETTLE = 600;

/** What sends no light down here: the sky, and ?dev's path lines. */
function apart(scene: THREE.Scene) {
  const all: THREE.Object3D[] = [];
  scene.traverse((o) => void ((o.name === "sky" || o.name === "nav") && all.push(o)));
  return all;
}

export function surroundLight(st: Stage) {
  const map = around(st.renderer, st.scene, u, { sun: mirrorU.cfPaneSun, sky: mirrorU.cfPaneSky });
  const on = () => st.graphics().lighting && st.graphics().sky && !st.graphics().ultra;
  let due = Infinity, built = false, timer = 0;
  const ask = () => {
    if (!on()) return map.free();
    due = performance.now() + SETTLE;
    clearTimeout(timer);
    timer = window.setTimeout(st.redraw, SETTLE + 20);
  };
  onBuilt(() => ((built = true), ask()));
  onDressed(ask);
  onClock(ask);
  onWeather(ask);
  st.onLevel(ask);
  let year = ui.get().year;
  ui.subscribe(() => year !== ui.get().year && ((year = ui.get().year), ask()));
  // before each frame, which must not be indoors: the outdoors may be hidden there
  st.animate(() => {
    if (!on() || ui.get().explore?.indoor) return;
    if (built && performance.now() >= due) (due = Infinity), map.draw(apart(st.scene));
    if (map.light()) st.redraw();
  });
}
