// "Show all on map": every spot a search lists as a pin at once (every washroom near you, every washroom in ES). Pins are
// CSS2D tags, drawn over the 3D view, so buildings and floors never hide them. Spots stacked on one another (a washroom on
// every floor) share one pin that names how many and their floors; a click hands back all of them, to list and pick one.
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { CampusScene } from "../../campus/scene";
import type { Stage } from "../../stage";
import { spotName, type Spot } from "../../ui/store.ts";

/** Spots closer than this (m, across) share a pin. */
const NEAR_M = 6;
/** The camera frames this many pins, the first (nearest) ones: framing every washroom on campus shows none readably. */
const FRAME = 8;

/** A pin's text: a room's name and floor ("ES 162 · Floor 1"), a place's name; for spots sharing it, listed bottom
 *  floor first, how many and their floors ("10 in ES · Floors 01–10"), or the first place's name and how many more. */
export function pinText(ss: Spot[]): string {
  const [s] = ss, last = ss[ss.length - 1];
  if ("kind" in s) return ss.length > 1 ? `${s.name} +${ss.length - 1}` : s.name;
  if (ss.length === 1) return `${spotName(s)} · Floor ${s.level}`;
  const span = "kind" in last || last.level === s.level ? `Floor ${s.level}` : `Floors ${s.level}–${last.level}`;
  return `${ss.length} in ${s.b} · ${span}`;
}

/** Points grouped greedily, in order, each with the first group within r of its first member: their indices. */
export function stacks(ps: { x: number; z: number }[], r: number): number[][] {
  const out: number[][] = [];
  ps.forEach((p, i) => {
    const g = out.find(([j]) => Math.hypot(ps[j].x - p.x, ps[j].z - p.z) < r);
    if (g) g.push(i);
    else out.push([i]);
  });
  return out;
}

export function shownPins(st: Stage, campus: CampusScene, look: (at: THREE.Vector3, size: number) => void) {
  const pins = new THREE.Group();
  st.scene.add(pins);
  /** Pin element -> its spots, bottom floor first, for the map's click handler (MapControls takes the pointer, as in campus/tags.ts). */
  const spotOf = new WeakMap<Element, Spot[]>();
  /** World point of s: a room or indoor place over its floor, an outdoor place high, clear of the models (main.ts goToPoi). */
  function at(s: Spot): THREE.Vector3 | null {
    if ("kind" in s) {
      const f = s.floorId ? campus.floor(s.floorId) : undefined;
      return new THREE.Vector3(s.x, f ? campus.y(f) + 0.6 : st.y(s.x, s.z) + 9, s.z);
    }
    const r = campus.resolve(s);
    return r && new THREE.Vector3(r[2][1], campus.y(r[1]) + 0.6, r[2][2]);
  }
  const clear = () => {
    if (!pins.children.length) return;
    pins.clear();
    st.redraw();
  };
  return {
    clear,
    /** Pin every spot and frame the first FRAME; the spots pinned (those with a place on the map), in order. */
    show(spots: Spot[]): Spot[] {
      clear();
      const box = new THREE.Box3();
      const found = spots.map((s) => [s, at(s)] as const).filter((a): a is [Spot, THREE.Vector3] => !!a[1]);
      for (const [n, g] of stacks(found.map(([, p]) => p), NEAR_M).entries()) {
        const up = g.map((i) => found[i]).sort((a, b) => a[1].y - b[1].y);
        const el = document.createElement("div");
        el.className = "tag pin shown";
        el.textContent = pinText(up.map(([s]) => s));
        spotOf.set(el, up.map(([s]) => s));
        const o = new CSS2DObject(el);
        o.position.copy(up[up.length - 1][1]); // over the top one
        if (n < FRAME) box.expandByPoint(o.position);
        pins.add(o);
      }
      if (found.length) {
        const size = box.getSize(new THREE.Vector3());
        look(box.getCenter(new THREE.Vector3()), Math.max(size.x, size.z) * 1.4 + 60);
      }
      st.redraw();
      return found.map(([s]) => s);
    },
    /** The spots of the pin under a click, if any. */
    hit: (e: MouseEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(".tag.shown");
      return el ? spotOf.get(el) : undefined;
    },
  };
}
