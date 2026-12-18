// The Road conditions layer on the map: a pin where each incident, detour and camera is, over the 3D view (CSS2D, like the
// tags of campus/tags.ts, so buildings never hide them), picked by a tap (main.ts pick calls click). The pins show while
// the layer is on, and the City is read only then.
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { latLonToWorld } from "../campus/model.ts";
import type { Stage } from "../stage";
import { ui } from "../ui/store.ts";
import { itemsOf, roadPick, roads, same, type Picked } from "./live.ts";
import { KIND, nameOf } from "./say.ts";
import "./traffic.css";

/** Pin height over the ground (m), clear of the models like shown.ts pins. */
const LIFT = 9;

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
    for (const p of data ? itemsOf(data) : []) {
      const el = document.createElement("div");
      el.className = `road-pin ${p.kind}`;
      el.title = `${KIND[p.kind]}: ${nameOf(p)}`;
      el.setAttribute("aria-label", el.title);
      itemOf.set(el, p);
      const o = new CSS2DObject(el), [x, z] = latLonToWorld(p.item.lat, p.item.lon);
      o.position.set(x, st.y(x, z) + LIFT, z);
      group.add(o);
    }
    mark();
    st.redraw();
  }
  /** The picked pin looks picked. */
  function mark() {
    const now = roadPick.get();
    for (const o of group.children) {
      const el = (o as CSS2DObject).element;
      el.classList.toggle("picked", !!now && same(itemOf.get(el)!, now));
    }
  }
  function sync() {
    const s = ui.get(), want = s.layers.roads;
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
