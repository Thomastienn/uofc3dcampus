// "Show all on map": every spot a search lists, pinned at once where it is (every washroom near you, every washroom in ES).
// Pins are CSS2D tags, drawn over the 3D view, so buildings and floors never hide them. A pin is the disc of its kind, the one its
// row has in the list, on its spot. The first ones have their names beside it where there is room, the rest once the camera is close:
// a chip per spot, top floor first (a washroom on every floor: a column of floors), each picked by a tap. Pins that would cover each
// other are one disc with their count; a tap on it zooms in.
import * as THREE from "three";
import { CSS2DObject, type CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import type { CampusScene } from "../../campus/scene";
import type { Stage } from "../../stage";
import { spotKey, spotName, ui, type Spot } from "../../ui/store.ts";
import { isWashroom } from "./cards/rowLine.ts";
import { whatWhere } from "./places.ts";

/** Spots closer than this (m, across) share a pin. */
const NEAR_M = 6;
/** The camera frames this many pins, the first (nearest) ones: framing every washroom on campus shows none readably. */
const FRAME = 8;
/** And this many of a best-first list, whose places can lie all over campus: the rows a folded phone sheet shows. */
export const FRAME_BEST = 2;
/** Screen size (px) of a chip: its height, its text per character and at most, and the rest across; how near two discs are one. */
const ROW_PX = 26, CHAR_PX = 7.5, TEXT_PX = 176, BESIDE_PX = 34, JOIN_PX = 22;

/** A column of chips that hides more of the map than this (m, up the screen at its spot) stays a count until the camera is closer:
 *  twelve washrooms over one stairwell hid the building. A tap on a count goes to where its column opens. */
const TALL_M = 30, ZOOM_M = 60;
/** Names hid the map: from farther than CLOSE_M only the first NAMED pins have theirs, with at most CHIPS each, and none among more than MANY. */
const MANY = 60, NAMED = 8, CHIPS = 3, CLOSE_M = 140;
/** Whether pin i of n, with this many places, m from the camera and its column up m high, may show its names. */
export const isNamed = (i: number, n: number, places: number, m: number, up: number) => up <= TALL_M && (m <= CLOSE_M || (n <= MANY && i < NAMED && places <= CHIPS));

/** A chip's text: a room's name and its floor, a locker bank's building and floor, where a printer is, or a place's name, a club's short one: "Physics and Astronomy Students' Association (PASA)" is PASA. */
export const chipText = (s: Spot) => ("kind" in s && s.kind === "locker" && s.floorId ? s.floorId.replace("/F", "/").split("/") : "kind" in s ? [(s.kind === "printer" && whatWhere(s)?.[1]) || (s.kind === "club" && /\(([A-Z]+)\)/.exec(s.name)?.[1]) || s.name] : [spotName(s), s.level]);

/** A pin on screen: its spot, its chips' size (w across from the spot, h up from it), and whether they may show. asked: the count tapped last: its
 *  names go first, and show even where the screen's edge or another pin is in their way. */
interface OnScreen { x: number; y: number; w: number; h: number; named: boolean; asked?: boolean }
/** How a pin shows: its names to one side of its disc, its disc alone, or counted in the disc of the pin with this index. */
type Shows = "right" | "left" | "disc" | number;
/** How each pin shows, in order (first = nearest to the user). The discs go first, so that no name covers one. */
export function declutter(ps: (OnScreen | null)[], width: number): Shows[] {
  const half = ROW_PX / 2, taken: { i: number; l: number; r: number; t: number; b: number }[] = [];
  const out = ps.map((p, i): Shows => {
    if (!p) return "disc";
    const at = taken.find((q) => Math.hypot(ps[q.i]!.x - p.x, ps[q.i]!.y - p.y) < JOIN_PX);
    if (at) return at.i;
    taken.push({ i, l: p.x - half, r: p.x + half, t: p.y - half, b: p.y + half });
    return "disc";
  });
  const counts = new Set(out);
  for (const own of [...taken].sort((a, b) => +!!ps[b.i]!.asked - +!!ps[a.i]!.asked)) {
    const p = ps[own.i]!;
    if (!p.named || counts.has(own.i)) continue;
    const sides = (["right", "left"] as const).map((side) => {
      const l = side === "right" ? p.x - half : p.x + half - p.w, box = { l, r: l + p.w, t: p.y + half - p.h, b: p.y + half };
      return { side, box, cut: Math.max(0, -box.l, box.r - width), over: taken.filter((q) => q !== own && box.l < q.r && q.l < box.r && box.t < q.b && q.t < box.b).length };
    });
    const best = sides.find((s) => !s.cut && !s.over) ?? (p.asked ? sides.sort((a, b) => a.over - b.over || a.cut - b.cut)[0] : undefined);
    if (!best) continue;
    Object.assign(own, best.box);
    out[own.i] = best.side;
  }
  return out;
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

/** frame: flies to where all of these points show beside the overlay (camera/fit.ts). */
export function shownPins(st: Stage, campus: CampusScene, look: (at: THREE.Vector3, size: number) => void, frame: (points: THREE.Vector3[], shown: () => boolean) => void, pick: (s: Spot) => void) {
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
  let marked: Spot | null = null;
  /** The pin of the count tapped last. */
  let asked: Element | null = null;
  /** The place whose card is open has the orange pin: its chip here goes, and its pin with nothing else on it. */
  function mark(os: CSS2DObject[]) {
    const { place } = ui.get(), key = place && spotKey(place);
    if (place === marked) return;
    marked = place;
    for (const { element: el } of os) {
      const chips = [...el.children];
      for (const c of chips) c.classList.toggle("picked", spotKey(spotOf.get(c)!) === key);
      el.classList.toggle("picked", chips.every((c) => c.classList.contains("picked")));
    }
  }
  function fold(r: CSS2DRenderer, cam: THREE.Camera) {
    const { width, height } = r.getSize(), os = pins.children as CSS2DObject[];
    mark(os);
    const across = 2 * Math.tan(((cam as THREE.PerspectiveCamera).fov * Math.PI) / 360) / height; // metres a pixel covers, per metre away
    const shows = declutter(os.map(({ element, position, userData: { w, h, names } }, i) => {
      const m = cam.position.distanceTo(position);
      v.copy(position).project(cam);
      return v.z > 1 || element.classList.contains("picked") ? null : { x: (v.x + 1) / 2 * width, y: (1 - v.y) / 2 * height, w, h, named: isNamed(i, os.length, names.length, m, h * across * m), asked: element === asked && m <= CLOSE_M };
    }), width);
    const names: string[][] = os.map((o) => [...o.userData.names]);
    shows.forEach((s, i) => typeof s === "number" && names[s].push(...names[i]));
    os.forEach(({ element: el, userData }, i) => {
      const s = shows[i], n = names[i].length, was = `${s} ${n}`;
      if (userData.shows === was) return;
      userData.shows = was;
      for (const c of ["left", "disc"]) el.classList.toggle(c, s === c);
      el.classList.toggle("in", typeof s === "number");
      el.classList.toggle("many", s === "disc" && n > 1);
      el.dataset.n = String(n);
      el.style.setProperty("--n", `"${n}"`);
      // its names, on hover and for a screen reader, while its chips are gone
      el.title = s === "disc" ? names[i].join(", ") : "";
      if (s === "disc") el.role = "img";
      else el.removeAttribute("role");
    });
  }
  const clear = () => {
    if (!pins.children.length) return;
    st.labels.domElement.classList.remove("listed");
    pins.clear();
    st.redraw();
  };
  return {
    clear,
    /** Pin every spot and frame the `first` pins; the spots pinned (those with a place on the map), in order. */
    show(spots: Spot[], first = FRAME): Spot[] {
      clear();
      marked = null;
      const found = spots.map((s) => [s, at(s)] as const).filter((a): a is [Spot, THREE.Vector3] => !!a[1]);
      const groups = stacks(found.map(([, p]) => p), NEAR_M);
      for (const [n, g] of groups.entries()) {
        const down = g.map((i) => found[i]).sort((a, b) => b[1].y - a[1].y);
        const el = document.createElement("div");
        el.className = "shown-pin";
        for (const [s] of down) {
          const chip = document.createElement("div"), [name, level] = chipText(s);
          chip.className = `tag poi shown-chip ${"kind" in s ? s.kind : isWashroom(s) ? "washroom" : ""}`;
          chip.title = name; // a long one is cut off
          chip.append(Object.assign(document.createElement("span"), { textContent: name }));
          if (level) chip.append(Object.assign(document.createElement("small"), { textContent: level }));
          spotOf.set(chip, s);
          el.append(chip);
        }
        const o = new CSS2DObject(el), names = down.map(([s]) => chipText(s).join(" "));
        o.position.copy(down[0][1]); // over the top one
        Object.assign(o.userData, { names, w: BESIDE_PX + Math.min(TEXT_PX, CHAR_PX * Math.max(...names.map((x) => x.length))), h: ROW_PX * down.length });
        pointOf.set(el, o.position);
        // CSS2DRenderer calls this before placing the pins, the first one first: fold them all for this view
        if (!n) o.onBeforeRender = (r, _s, cam) => fold(r as unknown as CSS2DRenderer, cam);
        pins.add(o);
      }
      // framed again as the list comes in under them, till they go or something is picked
      const { place, building } = ui.get(), isIn = () => !!pins.children.length && [null, place].includes(ui.get().place) && [null, building].includes(ui.get().building);
      st.labels.domElement.classList.toggle("listed", !!found.length); // the map's other places go (campus/tags.css)
      if (found.length) frame(pins.children.slice(0, first).map((o) => o.position), isIn);
      st.redraw();
      return found.map(([s]) => s);
    },
    /** A click on a pin: a chip, or a disc that stands for one spot, picks it; a count zooms in on it. Whether it was on one. */
    click(e: MouseEvent): boolean {
      const chip = document.elementFromPoint(e.clientX, e.clientY)?.closest(".shown-chip"), many = chip?.closest<HTMLElement>(".shown-pin.many");
      if (many) look(pointOf.get((asked = many))!, Number(many.dataset.n) > 4 ? ZOOM_M : 120);
      else if (chip) pick(spotOf.get(chip)!);
      return !!chip;
    },
  };
}
