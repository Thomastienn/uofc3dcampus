// What people left, on the map: one small bubble per place, its latest note, else what happened to most people there. While the list of what's on is
// open the bubbles are its events instead, and no others. Its own chunk, loaded once the map is up (main.ts). Settings, Labels takes notes and moments off.
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { CampusScene } from "../campus/scene";
import type { Tags } from "../campus/tags";
import { soon } from "../events/soon";
import { notes } from "../notes/live";
import { left } from "../notes/text";
import type { Stage } from "../stage";
import { actions, isSpot, ui } from "../ui/store";
import { find, type Where } from "./find";
import { moments } from "./live";
import "./moments.css";

/** The places marked, those with the latest: more would hide the map, and each is a search. */
const MARKS = 40;
/** kind: its look (moments.css). n: more than one is counted. */
interface Bubble { w: Where; kind: "note" | "moment" | "event"; text: string; n: number; open: () => void }

export function leftMarks(st: Stage, campus: CampusScene, tags: Tags) {
  const marks = new THREE.Group(), opens = new WeakMap<Element, () => void>();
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
  async function bubbles(): Promise<Bubble[]> {
    const pins = soon.get().pins;
    if (pins) return pins.map((p) => ({ ...p, kind: "event", n: 1 }));
    const all = left(notes.get().notes ?? [], moments.get().rows ?? [], moments.isMine), where = await find(all.map((x) => x.place), MARKS);
    return all.flatMap((x) => {
      const w = where.get(x.place);
      return w ? [{ w, kind: x.note ? "note" : "moment", text: x.short, n: x.n, open: () => (isSpot(w) ? actions.pickRoom(w) : actions.selectBuilding(w.id)) }] : [];
    });
  }
  let turn = 0;
  async function draw() {
    const mine = ++turn, all = await bubbles();
    if (mine !== turn) return;
    marks.clear();
    for (const { w, kind, text, n, open } of all) {
      const p = at(w);
      if (!p) continue;
      const el = document.createElement("div");
      el.className = `tag poi moment ${kind}`;
      el.title = text;
      el.append(Object.assign(document.createElement("span"), { textContent: text }));
      if (n > 1) el.append(Object.assign(document.createElement("small"), { textContent: String(n) }));
      opens.set(el, open);
      const o = new CSS2DObject(el);
      o.position.copy(p);
      marks.add(o);
    }
    st.redraw();
  }
  /** Not over a route, which has its own marks, nor in a past year. */
  const shows = () => !ui.get().route && ui.get().year === null;
  /** What the bubbles are drawn from: anything new here, and they are drawn again. */
  const from = () => [notes.get().notes, moments.get().rows, soon.get().pins, ui.get().explode, ui.get().allFound];
  let was: unknown[] = [];
  const changed = () => {
    if (marks.visible !== shows()) (marks.visible = shows()), st.redraw();
    const now = from();
    if (!ui.get().allFound || now.every((x, i) => x === was[i])) return;
    was = now;
    void draw();
  };
  for (const s of [ui, notes, moments, soon]) s.subscribe(changed);
  changed();
  void notes.load(), void moments.load();
  return {
    /** A click on a bubble opens its place's card, or its event's. Whether it was on one. */
    click(e: MouseEvent): boolean {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(".tag.moment"), open = el && opens.get(el);
      open?.();
      return !!open;
    },
  };
}
