// The notes people left, on the map close up: a small slip of paper at each place that has one, and the words of the one nearest the middle over its slip.
// While the list of what's on is open its events are pinned instead. Its own chunk, loaded once the map is up (main.ts). Settings, Labels takes the notes off.
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { CampusScene } from "../campus/scene";
import { ROOM_NEAR, type Tags } from "../campus/tags";
import { soon } from "../events/soon";
import type { Stage } from "../stage";
import { isSpot, ui } from "../ui/store";
import { find, type Where } from "./find";
import { notes } from "./live";
import "./marks.css";

/** The places marked, those with the latest: each is a search. */
const MARKS = 40;
/** The map lies still this long before another note is read out (ms). */
const REST = 250;
interface Mark { at: THREE.Vector3; text: string; open: () => void }

export function noteMarks(st: Stage, campus: CampusScene, tags: Tags) {
  const marks = new THREE.Group(), opens = new WeakMap<Element, () => void>();
  st.scene.add(marks);
  /** Where the place's own tag stands: the mark is lifted off it on screen (marks.css). */
  function spotOf(w: Where): THREE.Vector3 | undefined {
    if (!isSpot(w)) return tags.over(w.id)?.clone();
    if (!("kind" in w)) {
      const r = campus.resolve(w);
      return r ? new THREE.Vector3(r[2][1], campus.y(r[1]) + 0.6, r[2][2]) : undefined;
    }
    const f = w.floorId ? campus.floor(w.floorId) : undefined;
    return new THREE.Vector3(w.x, f ? campus.y(f) + 0.6 : st.y(w.x, w.z) + 3, w.z);
  }
  /** kind: its look (marks.css) and its turn for screen space (map/places/declutter.ts). */
  function put({ at, text, open }: Mark, kind: "event" | "note" | "said") {
    const el = document.createElement("div");
    el.className = `tag poi left ${kind}`;
    el.title = text;
    if (kind !== "note") el.append(Object.assign(document.createElement("span"), { textContent: text }));
    opens.set(el, open);
    const o = new CSS2DObject(el);
    o.position.copy(at);
    o.userData.near = kind === "event" ? Infinity : ROOM_NEAR;
    marks.add(o);
    return o;
  }
  const marked = (w: Where, text: string, open: () => void): Mark[] => {
    const at = spotOf(w);
    return at ? [{ at, text, open }] : [];
  };
  let slips: Mark[] = [], said: { of: Mark; o: CSS2DObject } | undefined;
  const within = (at: THREE.Vector3, near: number) => st.camera.position.distanceTo(at) < near;
  /** Reads out the note nearest the middle of the map. Where its words would cover another tag they stay hidden, and its slip alone shows. */
  function say() {
    const off = (m: Mark) => { if (!within(m.at, ROOM_NEAR)) return Infinity; const p = m.at.clone().project(st.camera); return p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1 ? Infinity : Math.hypot(p.x, p.y); };
    const [near] = slips.map((m) => ({ m, d: off(m) })).filter(({ d }) => d < Infinity).sort((a, b) => a.d - b.d);
    if (near?.m === said?.of) return;
    if (said) marks.remove(said.o);
    said = near && { of: near.m, o: put(near.m, "said") };
    st.redraw();
  }
  let turn = 0;
  async function draw() {
    const mine = ++turn, pins = soon.get().pins, all = pins ? [] : notes.get().latest ?? [], where = await find(all.map((x) => x.place), MARKS);
    if (mine !== turn) return;
    marks.clear();
    said = undefined;
    for (const p of pins ?? []) for (const m of marked(p.w, p.text, p.open)) put(m, "event");
    slips = all.flatMap((x) => { const w = where.get(x.place); return w ? marked(w, x.text, () => notes.open(w)) : []; });
    for (const m of slips) put(m, "note");
    say();
    st.redraw();
  }
  /** Not over a route, which has its own marks, nor in a past year. */
  const shows = () => !ui.get().route && ui.get().year === null;
  /** What the marks are drawn from: anything new here, and they are drawn again. */
  const from = () => [notes.get().latest, soon.get().pins, ui.get().explode, ui.get().allFound];
  let was: unknown[] = [];
  const changed = () => {
    if (marks.visible !== shows()) (marks.visible = shows()), st.redraw();
    const now = from();
    if (!ui.get().allFound || now.every((x, i) => x === was[i])) return;
    was = now;
    void draw();
  };
  for (const s of [ui, notes, soon]) s.subscribe(changed);
  let rest = 0;
  st.controls.addEventListener("change", () => (clearTimeout(rest), (rest = window.setTimeout(say, REST))));
  changed();
  void notes.load();
  return {
    /** Notes show as near as rooms do: from afar they are clutter. Events stay, as their list is open. Call before labels are drawn. */
    frame() { for (const o of marks.children) o.visible = within(o.position, o.userData.near); },
    /** A click on a mark opens its place's card at its notes, or its event's. Whether it was on one. */
    click(e: MouseEvent): boolean {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(".tag.left"), open = el && opens.get(el);
      open?.();
      return !!open;
    },
  };
}
