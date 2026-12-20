// "36% full" on each study area of the shown TFDL floor: a readout under the number tag of the area's first room
// (areas.ts), gone when the library's counts are too old.
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { CampusScene } from "../campus/scene";
import type { Stage } from "../stage";
import { ui } from "../ui/store.ts";
import { AREAS, isLive, leaves, tone } from "./areas.ts";
import { occupancy } from "./live.ts";

export function occupancyLabels({ redraw }: Stage, campus: CampusScene) {
  const group = new THREE.Group();
  group.name = "occupancy";
  let key = "", stop: (() => void) | null = null;

  function show() {
    const id = ui.get().floor, f = id?.startsWith("TFDL/") ? campus.floor(id) : undefined;
    const { data } = occupancy.get();
    const rows = f && isLive(data) ? leaves(data.rows).filter((r) => AREAS[r.name]?.f === id) : [];
    const now = `${f?.id} ${rows.map((r) => r.status + r.percent)}`;
    // ui updates often: redo them only when the floor (or its group, made again) or the counts changed
    if (now !== key || (f && group.parent !== f.group)) {
      key = now;
      group.clear(); // takes each label's element out of the page too
      group.removeFromParent();
      for (const r of rows) {
        const room = f!.rooms.find((x) => x[0] === AREAS[r.name].rooms[0]);
        if (!room) continue;
        const el = document.createElement("div");
        el.className = "tag occupancy";
        el.dataset.tone = tone(r.status);
        el.textContent = `${r.percent}% full`;
        const o = new CSS2DObject(el);
        o.position.set(room[1], 0.6, room[2]); // as its number tag (campus/tags.ts); occupancy.css moves it clear of that
        group.add(o);
      }
      f?.group.add(group);
      redraw();
    }
    if (f && !stop) stop = occupancy.subscribe(show);
    else if (!f && stop) stop(), (stop = null);
  }
  ui.subscribe(show);
}
