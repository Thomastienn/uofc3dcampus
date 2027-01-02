// Keeps lighting/around.ts's picture of the campus from above as the campus is: drawn again once it has stopped changing, lit anew when the sun moves.
import type * as THREE from "three";
import { moves } from "../../frame/over.ts";
import { around, aroundCounts } from "../../lighting/around.ts";
import type { Stage } from "../../stage.ts";
import { ui } from "../../ui/store.ts";
import { indoors, onBuilt, onClock, onDressed } from "../hooks.ts";
import { u } from "./grade.ts";
import { mirrorU } from "./windows/mirror.ts";

/** ms without a change before it is drawn: models come one by one while the map loads. */
const SETTLE = 600;

/** What sends no light: ?dev's path lines, and cars, which would stay in it where they were at that moment. */
function apart(scene: THREE.Scene) {
  const all: THREE.Object3D[] = [];
  scene.traverse((o) => void ((o.name === "nav" || moves(o)) && all.push(o)));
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
  onClock(ask); // the weather too, when it shows
  st.onLevel(ask);
  let year = ui.get().year;
  ui.subscribe(() => year !== ui.get().year && ((year = ui.get().year), ask()));
  // only by day and with the campus as it is: not indoors or under a picked floor, where the ground may be hidden, nor in a map mode's colours. Until then it waits
  const plain = () => aroundCounts() && st.ground.visible && ui.get().mapMode === "none" && !ui.get().explore?.indoor && !indoors();
  st.animate(() => {
    if (!on() || !plain()) return;
    if (built && performance.now() >= due) (due = Infinity), map.draw(apart(st.scene));
    if (map.light()) st.redraw();
  });
}
