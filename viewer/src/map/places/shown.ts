// "Show all on map": every spot a search lists, pinned at once where it is (every washroom near you, every washroom in ES).
// Pins are CSS2D tags, drawn over the 3D view, so buildings and floors never hide them. A dot marks each pin's spot; close
// up, a chip per spot stands over it, top floor first (a washroom on every floor: a column of floors), each picked by a tap.
// A pin whose chips would cover a nearer pin's folds to a count over its dot, so every spot shows without the chips piling
// up (far out, most fold), and so does a tall column; a tap on a count zooms in.
import * as THREE from "three";
import { CSS2DObject, type CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import type { CampusScene } from "../../campus/scene";
import type { Stage } from "../../stage";
import { spotName, type Spot } from "../../ui/store.ts";

/** Spots closer than this (m, across) share a pin. */
const NEAR_M = 6;
/** The camera frames this many pins, the first (nearest) ones: framing every washroom on campus shows none readably. */
const FRAME = 8;
/** And this many of a best-first list, whose places can lie all over campus: the rows a folded phone sheet shows. */
export const FRAME_BEST = 2;
/** Screen size (px) of a chip, per character and fixed, and of a folded pin. */
const CHAR_PX = 7.5, CHIP_PX = 30, ROW_PX = 22, FOLD_PX = 26;

/** A column of chips that hides more of the map than this (m, up the screen at its spot) folds until the camera is closer:
 *  twelve washrooms over one stairwell hid the building. A tap on a count goes to where its column opens. */
const TALL_M = 45, ZOOM_M = 60;

/** A chip's text: a room's name and its floor, a locker bank's building and floor, or a place's name, a club's short one: "Physics and Astronomy Students' Association (PASA)" is PASA. */
export const chipText = (s: Spot) => ("kind" in s && s.kind === "locker" && s.floorId ? s.floorId.replace("/F", "/").split("/") : "kind" in s ? [(s.kind === "club" && /\(([A-Z]+)\)/.exec(s.name)?.[1]) || s.name] : [spotName(s), s.level]);

/** A pin on screen: its point, and its chips' box (w across, h up from the point). */
interface OnScreen { x: number; y: number; w: number; h: number; tall?: boolean }
/** Which pins fold, in order (first = nearest to the user, kept open): each whose chips would cover a pin placed before it, or are a tower. */
export function declutter(ps: (OnScreen | null)[]): boolean[] {
  const placed: { l: number; r: number; t: number; b: number }[] = [];
  const box = (p: OnScreen, w: number, h: number) => ({ l: p.x - w / 2, r: p.x + w / 2, t: p.y - h, b: p.y });
  return ps.map((p) => {
    if (!p) return false;
    const open = box(p, p.w, p.h), hit = p.tall || placed.some((q) => open.l < q.r && q.l < open.r && open.t < q.b && q.t < open.b);
    placed.push(hit ? box(p, FOLD_PX, FOLD_PX) : open);
    return hit;
  });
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

export function shownPins(st: Stage, campus: CampusScene, look: (at: THREE.Vector3, size: number) => void, pick: (s: Spot) => void) {
  const pins = new THREE.Group();
  st.scene.add(pins);
  /** Chip element -> its spot, folded pin -> its point, for the map's click handler (MapControls takes the pointer, as in campus/tags.ts). */
  const spotOf = new WeakMap<Element, Spot>(), pointOf = new WeakMap<Element, THREE.Vector3>();
  /** World point of s: a room or indoor place over its floor, an outdoor place high, clear of the models (campus/selection/select.ts goToPoi). */
  function at(s: Spot): THREE.Vector3 | null {
    if ("kind" in s) {
      const f = s.floorId ? campus.floor(s.floorId) : undefined;
      return new THREE.Vector3(s.x, f ? campus.y(f) + 0.6 : st.y(s.x, s.z) + 9, s.z);
    }
    const r = campus.resolve(s);
    return r && new THREE.Vector3(r[2][1], campus.y(r[1]) + 0.6, r[2][2]);
  }
  const v = new THREE.Vector3();
  function fold(r: CSS2DRenderer, cam: THREE.Camera) {
    const { width, height } = r.getSize(), os = pins.children as CSS2DObject[];
    const across = 2 * Math.tan(((cam as THREE.PerspectiveCamera).fov * Math.PI) / 360) / height; // metres a pixel covers, per metre away
    const folded = declutter(os.map((o) => {
      const tall = o.userData.h * across * cam.position.distanceTo(o.position) > TALL_M;
      v.copy(o.position).project(cam);
      return v.z > 1 ? null : { x: (v.x + 1) / 2 * width, y: (1 - v.y) / 2 * height, w: o.userData.w, h: o.userData.h, tall };
    }));
    os.forEach((o, i) => o.element.classList.toggle("far", folded[i]));
  }
  const clear = () => {
    if (!pins.children.length) return;
    pins.clear();
    st.redraw();
  };
  return {
    clear,
    /** Pin every spot and frame the first `frame` pins; the spots pinned (those with a place on the map), in order. */
    show(spots: Spot[], frame = FRAME): Spot[] {
      clear();
      const box = new THREE.Box3();
      const found = spots.map((s) => [s, at(s)] as const).filter((a): a is [Spot, THREE.Vector3] => !!a[1]);
      for (const [n, g] of stacks(found.map(([, p]) => p), NEAR_M).entries()) {
        const down = g.map((i) => found[i]).sort((a, b) => b[1].y - a[1].y);
        const el = document.createElement("div");
        el.className = "shown-pin";
        el.dataset.n = String(g.length);
        for (const [s] of down) {
          const chip = document.createElement("div"), [name, level] = chipText(s);
          chip.className = "tag shown-chip";
          chip.textContent = name;
          if (level) chip.append(Object.assign(document.createElement("small"), { textContent: level }));
          spotOf.set(chip, s);
          el.append(chip);
        }
        const o = new CSS2DObject(el);
        o.position.copy(down[0][1]); // over the top one
        o.userData.w = CHIP_PX + CHAR_PX * Math.max(...down.map(([s]) => chipText(s).join(" ").length));
        o.userData.h = ROW_PX * down.length;
        pointOf.set(el, o.position);
        // CSS2DRenderer calls this before placing the pins, the first one first: fold them all for this view
        if (!n) o.onBeforeRender = (r, _s, cam) => fold(r as unknown as CSS2DRenderer, cam);
        if (n < frame) box.expandByPoint(o.position);
        pins.add(o);
      }
      if (found.length) {
        const size = box.getSize(new THREE.Vector3());
        look(box.getCenter(new THREE.Vector3()), Math.max(size.x, size.z) * 1.4 + 60);
      }
      st.redraw();
      return found.map(([s]) => s);
    },
    /** A click on a pin: a chip picks its spot, a folded pin zooms in on it. Whether it was on one. */
    click(e: MouseEvent): boolean {
      const el = document.elementFromPoint(e.clientX, e.clientY), chip = el?.closest(".shown-chip"), pin = el?.closest(".shown-pin.far");
      const s = chip && spotOf.get(chip), p = pin && pointOf.get(pin);
      if (s && !pin) pick(s);
      else if (p) look(p, Number((pin as HTMLElement).dataset.n) > 4 ? ZOOM_M : 120);
      return !!(s || p);
    },
  };
}
