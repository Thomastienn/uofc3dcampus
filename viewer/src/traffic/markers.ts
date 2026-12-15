// The Road conditions layer on the map: a pin where each incident, detour and camera is, over the 3D view (CSS2D, like the
// tags of campus/tags.ts, so buildings never hide them), picked by a tap (main.ts pick calls click). The pins show while
// the layer is on, and the City is read only then.
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { latLonToWorld } from "../campus/model.ts";
import type { Stage } from "../stage";
import { ui } from "../ui/store.ts";
import { roadPick, roads, type Picked } from "./live.ts";

/** Pin height over the ground (m), clear of the models like shown.ts pins. */
const LIFT = 9;

const title = (p: Picked) => (p.kind === "camera" ? `Traffic camera: ${p.item.name}` : `${p.kind === "incident" ? "Traffic incident" : "Construction detour"}: ${p.item.what}`);

export function roadMarkers(st: Stage) {
  const group = new THREE.Group();
  group.name = "roads";
  st.scene.add(group);
  /** Pin element -> what it is, for the click handler (MapControls takes the pointer). */
  const itemOf = new WeakMap<Element, Picked>();
  let on = false;

  function draw() {
    group.clear(); // takes each pin's element out of the page too
    const data = on ? roads.get().data : null;
    const all: Picked[] = data ? [
      ...data.cameras.map((item): Picked => ({ kind: "camera", item })),
      ...data.detours.map((item): Picked => ({ kind: "detour", item })),
      ...data.incidents.map((item): Picked => ({ kind: "incident", item })), // last: over the rest
    ] : [];
    for (const p of all) {
      const el = document.createElement("div");
      el.className = `road-pin ${p.kind}`;
      el.title = title(p);
      el.setAttribute("aria-label", title(p));
      itemOf.set(el, p);
      const o = new CSS2DObject(el), [x, z] = latLonToWorld(p.item.lat, p.item.lon);
      o.position.set(x, st.y(x, z) + LIFT, z);
      group.add(o);
    }
    mark();
    st.redraw();
  }
  /** The picked pin looks picked. The pick is kept across a read when the City still lists it as it was. */
  function mark() {
    const now = roadPick.get();
    for (const o of group.children) {
      const el = (o as CSS2DObject).element, p = itemOf.get(el);
      el.classList.toggle("picked", !!now && !!p && p.kind === now.kind && JSON.stringify(p.item) === JSON.stringify(now.item));
    }
  }
  function sync() {
    const s = ui.get(), want = s.layers.traffic;
    group.visible = want && !s.explore;
    if (want === on) return;
    on = want;
    roads.run(on);
    if (!on) roadPick.set(null);
    draw();
  }
  roads.subscribe(draw);
  roadPick.subscribe(mark);
  ui.subscribe(sync);
  return {
    /** A click on a pin picks it; whether it was on one. */
    click(e: MouseEvent): boolean {
      const pin = document.elementFromPoint(e.clientX, e.clientY)?.closest(".road-pin"), p = pin && itemOf.get(pin);
      if (p) roadPick.set(p);
      return !!p;
    },
  };
}
