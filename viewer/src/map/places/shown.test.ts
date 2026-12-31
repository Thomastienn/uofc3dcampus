import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { CampusScene } from "../../campus/scene.ts";
import type { Stage } from "../../stage.ts";
import { ui, type PoiRef } from "../../ui/store.ts";
import { chipText, declutter, isNamed, shownPins, stacks } from "./shown.ts";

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

const on = (x: number, y: number, named = true) => ({ x, y, w: 100, h: 26, named });

test("a pin has its name on the side with room: right, else left, else its disc alone, and none covers a disc or runs off the screen", () => {
  assert.deepEqual(declutter([on(50, 100), on(300, 100)], 400), ["right", "right"]);
  assert.deepEqual(declutter([on(350, 100)], 400), ["left"], "its name would leave the screen");
  assert.deepEqual(declutter([on(200, 100), on(240, 100, false)], 400), ["left", "disc"], "a later pin's disc is in the way");
  assert.deepEqual(declutter([on(200, 100), on(240, 100, false), on(160, 100, false)], 400), ["disc", "disc", "disc"]);
  assert.deepEqual(declutter([on(200, 100, false)], 400), ["disc"]);
});

test("a tapped count shows its names, first of all and on the side with more room", () => {
  const phone = 390, column = (x: number, asked: boolean) => ({ x, y: 300, w: 210, h: 52, named: true, asked });
  assert.deepEqual(declutter([column(195, false)], phone), ["disc"], "too wide for either side");
  assert.deepEqual([declutter([column(190, true)], phone), declutter([column(200, true)], phone)], [["right"], ["left"]]);
  const above = { ...on(230, 270, true), w: 180 };
  assert.deepEqual([declutter([above, column(195, false)], phone), declutter([above, column(195, true)], phone)], [["left", "disc"], ["disc", "left"]], "before a nearer pin's name");
  assert.deepEqual(declutter([on(240, 300, false), on(230, 280, false), on(150, 300, false), column(195, true)], phone).at(-1), "left", "over the fewest pins where there is no free side");
});

test("pins that would cover each other are one disc with their count, and one behind the camera is none", () => {
  assert.deepEqual(declutter([on(200, 100), on(210, 110), null, on(300, 300)], 400), ["disc", 0, "disc", "right"]);
});

/** An element as far as the pins need one. */
function el() {
  const classes = new Set<string>(), children: unknown[] = [];
  return {
    style: { setProperty() {} }, dataset: {} as Record<string, string>, children, title: "", append: (x: unknown) => void children.push(x), setAttribute() {}, removeAttribute() {}, ownerDocument: { defaultView: { Element: class {} } },
    classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c), contains: (c: string) => classes.has(c), toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c), on) },
  };
}
/** The pins of these spots, on a flat map, and what they asked the camera to frame. */
function pinned(spots: PoiRef[], first?: number) {
  const scene = new THREE.Scene(), asked: { points: THREE.Vector3[]; shown: () => boolean }[] = [];
  const st = { scene, y: () => 0, redraw() {}, labels: { domElement: el() } } as unknown as Stage;
  const pins = shownPins(st, {} as CampusScene, () => {}, (points, shown) => asked.push({ points, shown }), () => {});
  pins.show(spots, first);
  const os = scene.children[0].children as CSS2DObject[];
  const draw = (away = 0) => {
    const cam = new THREE.PerspectiveCamera();
    cam.position.z = away;
    cam.updateMatrixWorld();
    os[0].onBeforeRender({ getSize: () => ({ width: 400, height: 800 }) } as never, null as never, cam);
  };
  return { pins, os, asked: asked[0], draw, layer: st.labels.domElement };
}
/** Runs f with a document that makes such elements, and the state put back after it. */
function withPage(f: () => void) {
  const was = { document: globalThis.document, place: ui.get().place };
  (globalThis as unknown as { document: unknown }).document = { createElement: el };
  try { f(); } finally { (globalThis as unknown as { document: unknown }).document = was.document; ui.set({ place: was.place }); }
}

test("the camera frames the first pins only, until they are cleared or a place is picked", () => withPage(() => {
  const spots = [0, 100, 200].map((x) => ({ ...water(`${x}`), x }));
  const { pins, asked, layer } = pinned(spots, 2);
  assert.deepEqual(asked.points.map((p) => p.x), [0, 100]);
  assert.ok(layer.classList.contains("listed"), "the map's other places are off");
  assert.equal(asked.shown(), true);
  ui.set({ place: spots[2] });
  assert.equal(asked.shown(), false);
  ui.set({ place: null });
  assert.equal(asked.shown(), true);
  pins.clear();
  assert.equal(asked.shown(), false);
  assert.ok(!layer.classList.contains("listed"));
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

test("from far the first few pins have names, none among very many; near, every one may, but for a tower of them", () => {
  assert.deepEqual([isNamed(0, 40, 1, 400, 5), isNamed(0, 40, 7, 400, 20), isNamed(20, 40, 1, 400, 5), isNamed(0, 200, 1, 400, 5)], [true, false, false, false]);
  assert.deepEqual([isNamed(150, 200, 7, 90, 12), isNamed(0, 5, 12, 120, 40)], [true, false]);
});

test("two places too close to tell apart from here are one count, which names both; nearer they part", () => withPage(() => {
  const { os, draw } = pinned([water("Fountain"), { ...water("Tap"), x: 20 }]), look = () => os.map(({ element: e }) => [["many", "in"].filter((c) => e.classList.contains(c)).join(), e.title]);
  draw(2000);
  assert.deepEqual(look(), [["many", "Fountain, Tap"], ["in", ""]]);
  draw(100);
  assert.deepEqual(look().map(([c]) => c), ["", ""]);
}));
