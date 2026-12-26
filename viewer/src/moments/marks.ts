// Moments on the map: a small bubble over each place where something happened to someone, saying what most people had happen there. Its own
// chunk, loaded once the map is up (main.ts). Settings, Labels takes them off.
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { CampusScene } from "../campus/scene";
import type { Tags } from "../campus/tags";
import type { Stage } from "../stage";
import { actions, isSpot, ui } from "../ui/store";
import { find, type Where } from "./find";
import { byPlace, label, say } from "./list";
import { moments } from "./live";
import "./moments.css";

/** The places marked, those with the latest: more would hide the map, and each is a search. */
const MARKS = 40;

export function momentMarks(st: Stage, campus: CampusScene, tags: Tags) {
  const marks = new THREE.Group(), whereOf = new WeakMap<Element, Where>();
  st.scene.add(marks);
  /** Where the place's own tag stands: the bubble is lifted off it on screen (moments.css). */
  function at(w: Where): THREE.Vector3 | undefined {
    if (!isSpot(w)) return tags.over(w.id)?.clone();
    if (!("kind" in w)) {
      const r = campus.resolve(w);
      return r ? new THREE.Vector3(r[2][1], campus.y(r[1]) + 0.6, r[2][2]) : undefined;
    }
    const f = w.floorId ? campus.floor(w.floorId) : undefined;
    return new THREE.Vector3(w.x, f ? campus.y(f) + 0.6 : st.y(w.x, w.z) + 3, w.z);
  }
  let turn = 0;
  async function draw() {
    const mine = ++turn, latest = byPlace(moments.get().rows ?? []).slice(0, MARKS), where = await find(latest.map(([place]) => place));
    if (mine !== turn) return;
    marks.clear();
    for (const [place, rows] of latest) {
      const w = where.get(place), p = w && at(w);
      if (!p) continue;
      const el = document.createElement("div");
      el.className = "tag poi moment";
      el.title = say(rows[0], moments.isMine(place, rows[0].what));
      el.append(Object.assign(document.createElement("span"), { textContent: label(rows[0].what) }));
      if (rows[0].n > 1) el.append(Object.assign(document.createElement("small"), { textContent: String(rows[0].n) }));
      whereOf.set(el, w);
      const o = new CSS2DObject(el);
      o.position.copy(p);
      marks.add(o);
    }
    st.redraw();
  }
  /** Not over a route, which has its own marks, nor in a past year. */
  const shows = () => !ui.get().route && ui.get().year === null;
  let rows = moments.get().rows, { explode, allFound } = ui.get();
  const changed = () => {
    const s = ui.get(), m = moments.get();
    if (marks.visible !== shows()) (marks.visible = shows()), st.redraw();
    if (!s.allFound || (rows === m.rows && explode === s.explode && allFound)) return;
    (rows = m.rows), ({ explode, allFound } = s);
    void draw();
  };
  marks.visible = shows();
  ui.subscribe(changed), moments.subscribe(changed);
  if (rows && allFound) void draw();
  void moments.load();
  return {
    /** A click on a bubble opens its place's card. Whether it was on one. */
    click(e: MouseEvent): boolean {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(".tag.moment"), w = el && whereOf.get(el);
      if (w) isSpot(w) ? actions.pickRoom(w) : actions.selectBuilding(w.id);
      return !!w;
    },
  };
}
