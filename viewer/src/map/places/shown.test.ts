import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { CampusScene } from "../../campus/scene.ts";
import type { Stage } from "../../stage.ts";
import { ui, type PoiRef } from "../../ui/store.ts";
import { chipText, declutter, nameless, shownPins, stacks } from "./shown.ts";

const room = (room: string, level: string) => ({ b: "ES", bName: "Earth Sciences", f: `ES-${level}`, level, room });
const water = (name: string) => ({ kind: "water" as const, name, sub: "Drinking water", x: 0, z: 0 });

test("a chip names its room and floor, or its place", () => {
  assert.deepEqual(chipText(room("162", "01")), ["ES 162", "01"]);
  assert.deepEqual(chipText(water("Fountain")), ["Fountain"]);
  const club = (name: string) => chipText({ ...water(name), kind: "club" });
  assert.deepEqual([club("Women in Science and Engineering (WISE)"), club("Kula Ring (anthropology club)")], [["WISE"], ["Kula Ring (anthropology club)"]]);
});

test("spots within r of a group's first share its pin, in order", () => {
  const ps = [{ x: 0, z: 0 }, { x: 50, z: 0 }, { x: 3, z: 4 }, { x: 0, z: 6 }];
  assert.deepEqual(stacks(ps, 6), [[0, 2], [1], [3]]);
});

test("a pin whose chips would cover one placed before it folds; off-screen pins stay open", () => {
  const p = (x: number, y: number) => ({ x, y, w: 100, h: 44 });
  assert.deepEqual(declutter([p(0, 100), p(50, 120), p(300, 100), null, p(300, 300)]), [false, true, false, false, false]);
});

test("a tower of chips folds even with nothing under it", () => {
  assert.deepEqual(declutter([{ x: 100, y: 400, w: 90, h: 264, tall: true }, { x: 300, y: 400, w: 90, h: 44 }]), [true, false]);
});

/** An element as far as the pins need one. */
function el() {
  const classes = new Set<string>(), children: unknown[] = [];
  return {
    style: {}, dataset: {} as Record<string, string>, children, title: "", append: (x: unknown) => void children.push(x), setAttribute() {}, removeAttribute() {}, ownerDocument: { defaultView: { Element: class {} } },
    classList: { add: (c: string) => classes.add(c), contains: (c: string) => classes.has(c), toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c), on) },
  };
}
/** The pins of these spots, on a flat map, and what they asked the camera to frame. */
function pinned(spots: PoiRef[], first?: number) {
  const scene = new THREE.Scene(), asked: { points: THREE.Vector3[]; shown: () => boolean }[] = [];
  const st = { scene, y: () => 0, redraw() {} } as unknown as Stage;
  const pins = shownPins(st, {} as CampusScene, () => {}, (points, shown) => asked.push({ points, shown }), () => {});
  pins.show(spots, first);
  const os = scene.children[0].children as CSS2DObject[];
  const draw = () => os[0].onBeforeRender({ getSize: () => ({ width: 400, height: 800 }) } as never, null as never, new THREE.PerspectiveCamera());
  return { pins, os, asked: asked[0], draw };
}
/** Runs f with a document that makes such elements, and the state put back after it. */
function withPage(f: () => void) {
  const was = { document: globalThis.document, place: ui.get().place };
  (globalThis as unknown as { document: unknown }).document = { createElement: el };
  try { f(); } finally { (globalThis as unknown as { document: unknown }).document = was.document; ui.set({ place: was.place }); }
}

test("the camera frames the first pins only, until they are cleared or a place is picked", () => withPage(() => {
  const spots = [0, 100, 200].map((x) => ({ ...water(`${x}`), x }));
  const { pins, asked } = pinned(spots, 2);
  assert.deepEqual(asked.points.map((p) => p.x), [0, 100]);
  assert.equal(asked.shown(), true);
  ui.set({ place: spots[2] });
  assert.equal(asked.shown(), false);
  ui.set({ place: null });
  assert.equal(asked.shown(), true);
  pins.clear();
  assert.equal(asked.shown(), false);
}));

test("the place whose card is open has no chip of its own, and no pin where it stood alone", () => withPage(() => {
  const near = { ...water("Tap"), x: 2 }, spots = [water("Fountain"), near, { ...water("Far"), x: 300 }];
  const { os, draw } = pinned(spots);
  const picked = () => os.map(({ element }) => [element, ...element.children].map((e) => e.classList.contains("picked")));
  ui.set({ place: { ...near } }); // the card's own copy of it
  draw();
  assert.deepEqual(picked(), [[false, false, true], [false, false]]);
  ui.set({ place: { ...spots[2] } });
  draw();
  assert.deepEqual(picked(), [[false, false, false], [true, true]]);
  ui.set({ place: null });
  draw();
  assert.deepEqual(picked(), [[false, false, false], [false, false]]);
}));

test("among many pins only the first keep their names, the rest once the camera is near", () => {
  assert.deepEqual([nameless(0, 200, 1, 400), nameless(0, 200, 7, 400), nameless(50, 200, 1, 400), nameless(50, 200, 7, 90), nameless(30, 40, 1, 400)], [false, true, true, false, false]);
  assert.deepEqual(declutter([{ x: 0, y: 100, w: 90, h: 44, nameless: true }, { x: 60, y: 100, w: 60, h: 44 }]), [true, false]);
});
