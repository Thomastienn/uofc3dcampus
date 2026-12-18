// A marker on the map for each spot with a scooter or e-bike free to unlock now (view.ts spots): a disc coloured by operator, with
// the kind's icon. CSS2D, over the 3D view like the other tags; gone in an indoor floor view and in Explore, where a marker
// out in the street would cover the plans. A tap picks the spot's vehicles for the card (ScooterPanel.tsx).
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { Stage } from "../stage";
import { ui } from "../ui/store.ts";
import { latLonToWorld } from "../campus/model.ts";
import { FEEDS } from "./feeds.ts";
import { scooters } from "./live.ts";
import { kindName, same, showing, spots, usable } from "./view.ts";
import type { Vehicle } from "./read.ts";
import "./scooters.css";

/** Metres over the ground: clear of the road surface, under the building tags. */
const LIFT = 1.5;

export function scooterMarkers(st: Stage) {
  const group = new THREE.Group();
  group.name = "scooters";
  st.scene.add(group);
  /** Marker element -> the vehicles at its spot, for the click handler (MapControls takes the pointer, as in campus/tags.ts). */
  const at = new WeakMap<Element, Vehicle[]>();
  /** What the markers show, so the ui's many updates redo nothing. */
  let drawn = "";

  function show() {
    const s = ui.get(), { data, picked } = scooters.get(), on = showing(s);
    scooters.watch(on);
    if (!on && picked) return scooters.pick(null); // emits: show() runs again
    const list = on && data ? usable(data) : [], key = `${on && data?.got} ${list.length}`;
    let changed = false;
    if (key !== drawn) {
      drawn = key;
      changed = true;
      group.clear(); // takes each marker's element out of the page too
      for (const vs of spots(list)) {
        const [{ op, kind, lat, lon }] = vs, el = document.createElement("div");
        const feed = FEEDS.find((f) => f.op === op)!;
        el.className = `scooter ${kind === "e-bike" ? "ebike" : "kick"}`;
        el.style.setProperty("--poi", feed.color);
        el.title = vs.length > 1 ? `${vs.length} shared scooters and e-bikes` : `${feed.name} ${kindName(kind)}`;
        if (vs.length > 1) el.dataset.n = String(vs.length);
        at.set(el, vs);
        const o = new CSS2DObject(el), [x, z] = latLonToWorld(lat, lon);
        o.position.set(x, 0, z);
        group.add(o);
      }
    }
    for (const o of group.children) {
      const el = (o as CSS2DObject).element, y = st.y(o.position.x, o.position.z) + LIFT; // the ground may load after the first answer
      changed ||= y !== o.position.y;
      o.position.y = y;
      const mine = !!picked && at.get(el)!.some((v) => picked.some((p) => same(p, v)));
      changed ||= el.classList.contains("picked") !== mine;
      el.classList.toggle("picked", mine);
    }
    if (changed) st.redraw();
  }
  ui.subscribe(show);
  scooters.subscribe(show);
  show();

  return {
    /** A click on a marker picks the vehicles at its spot, one elsewhere on the map drops them. Whether it was on a marker. */
    click(e: MouseEvent): boolean {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(".scooter"), vs = (el && at.get(el)) || null;
      scooters.pick(vs);
      return !!vs;
    },
  };
}
