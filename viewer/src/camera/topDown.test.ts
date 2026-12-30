import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { MapControls } from "three/addons/controls/MapControls.js";
import { ui } from "../ui/store.ts";
import { topDown } from "./topDown.ts";

function fakeDom() {
  const listeners = new Map<string, ((e: unknown) => void)[]>();
  const add = (t: string, f: (e: unknown) => void) => listeners.set(t, [...(listeners.get(t) ?? []), f]);
  const remove = (t: string, f: (e: unknown) => void) => listeners.set(t, (listeners.get(t) ?? []).filter((x) => x !== f));
  const captured = new Set<number>();
  const el = {
    clientWidth: 390, clientHeight: 844, style: {} as Record<string, string>,
    addEventListener: add, removeEventListener: remove, setPointerCapture: (id: number) => void captured.add(id), releasePointerCapture: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
    getRootNode: () => ({ addEventListener: () => {}, removeEventListener: () => {} }),
    ownerDocument: { addEventListener: () => {}, removeEventListener: () => {} },
  };
  const emit = (t: string, e: object) => { for (const f of listeners.get(t) ?? []) f(e); };
  return { el: el as unknown as HTMLElement, emit, captured };
}

test("topDown rotates the compass needle in project() without mutating documentElement on controls change", () => {
  let rootWrites = 0;
  const prevDoc = globalThis.document, prevRaf = globalThis.requestAnimationFrame;
  (globalThis as unknown as { document: unknown }).document = {
    documentElement: { style: { setProperty: () => void rootWrites++ } },
  };
  (globalThis as unknown as { requestAnimationFrame: unknown }).requestAnimationFrame = () => 0;
  try {
    const { el, emit } = fakeDom();
    const camera = new THREE.PerspectiveCamera(45, 390 / 844, 1, 20000);
    camera.position.set(0, 300, 300);
    const controls = new MapControls(camera, el);
    const top = topDown(camera, controls, el, false);

    let transformWrites = 0, lastTransform = "";
    const needle = {
      style: {
        get transform() { return lastTransform; },
        set transform(v: string) { transformWrites++; lastTransform = v; },
      },
    } as unknown as SVGElement;
    top.setNeedle(needle);
    assert.equal(transformWrites, 1);
    assert.equal(lastTransform, "rotate(0rad)");

    // Rotate camera and fire controls change (as happens on every 2-finger pointermove)
    camera.position.set(300, 300, 0);
    controls.update();
    assert.equal(rootWrites, 0, "must never write --north on document.documentElement");
    assert.equal(transformWrites, 1, "must not write DOM transform inside controls change");

    // Flushing once in project() (prerender) updates the needle exactly once
    top.project();
    assert.equal(transformWrites, 2);
    assert.match(lastTransform, /^rotate\(/);
    assert.notEqual(lastTransform, "rotate(0rad)");

    // Second project() with unchanged azimuth skips redundant DOM write
    top.project();
    assert.equal(transformWrites, 2);

    // Turned: past two degrees, until back within half a degree of north
    const turnedAt = (deg: number) => {
      camera.position.set(300 * Math.sin(deg * Math.PI / 180), 300, 300 * Math.cos(deg * Math.PI / 180));
      controls.update();
      top.project();
      return ui.get().turned;
    };
    assert.deepEqual([90, 1, 0, 1, -3, -1, 0].map(turnedAt), [true, true, false, false, true, true, false]);
    transformWrites = 2;

    // 2D two-finger twist also avoids writing documentElement or needle inside pointermove
    top.setTopDown(true);
    emit("pointerdown", { pointerType: "touch", pointerId: 1, clientX: 100, clientY: 200 });
    emit("pointerdown", { pointerType: "touch", pointerId: 2, clientX: 200, clientY: 200 });
    emit("pointermove", { pointerType: "touch", pointerId: 2, clientX: 200, clientY: 250 });
    assert.equal(rootWrites, 0);
    assert.equal(transformWrites, 2);
  } finally {
    (globalThis as unknown as { document: unknown }).document = prevDoc;
    (globalThis as unknown as { requestAnimationFrame: unknown }).requestAnimationFrame = prevRaf;
  }
});

test("the map starts in 2D on a phone and in 3D elsewhere, until the user picks; a link does not remember what it opens", () => {
  const saved = new Map<string, string>(), was = Object.getOwnPropertyDescriptor(globalThis, "localStorage"), raf = globalThis.requestAnimationFrame;
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v) } });
  globalThis.requestAnimationFrame = () => 0;
  try {
    const visit = (phone: boolean) => {
      const { el } = fakeDom(), camera = new THREE.PerspectiveCamera(45, 1, 1, 20000);
      camera.position.set(0, 300, 300);
      return topDown(camera, new MapControls(camera, el), el, phone);
    };
    const flat = () => ui.get().topDown;
    visit(false), assert.ok(!flat());
    const top = visit(true);
    assert.ok(flat());
    top.open(false, false); // a tilted #cam
    assert.ok(!flat() && !saved.size);
    visit(true), assert.ok(flat());
    visit(true).setTopDown(false);
    visit(true), assert.ok(!flat(), "3D picked on a phone");
    visit(false).setTopDown(true);
    const mine = visit(false);
    assert.ok(flat(), "2D picked on a desktop");
    mine.open(false, false), assert.ok(flat(), "over a tilted #cam too");
    mine.open(false, true), assert.ok(!flat(), "?map=3D");
    visit(false), assert.ok(flat());
  } finally {
    was ? Object.defineProperty(globalThis, "localStorage", was) : Reflect.deleteProperty(globalThis, "localStorage");
    globalThis.requestAnimationFrame = raf;
  }
});

test("one finger pans and never turns the map: a finger lifted off a tag that has gone is not kept, and a drag ends turning with the phone", () => {
  const raf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  try {
    const { el, emit, captured } = fakeDom(), camera = new THREE.PerspectiveCamera(45, 390 / 844, 1, 20000);
    camera.position.set(0, 300, 0.03);
    const controls = new MapControls(camera, el);
    topDown(camera, controls, el, true);
    const touch = (type: string, pointerId: number, clientX: number, clientY: number) =>
      emit(type, { pointerType: "touch", pointerId, clientX, clientY, pageX: clientX, pageY: clientY });
    // a lift reaches the map only from a finger it captured, once the tag under that finger is out of the page
    touch("pointerdown", 1, 100, 200);
    touch("pointerdown", 2, 200, 200);
    for (const id of [1, 2]) if (captured.has(id)) touch("pointerup", id, 200, 200);
    touch("pointerdown", 3, 100, 300);
    touch("pointermove", 3, 180, 420);
    assert.ok(Math.abs(controls.getAzimuthalAngle()) < 1e-6, "one finger turned the map");
    touch("pointerup", 3, 180, 420);

    ui.set({ headingUp: true });
    touch("pointerdown", 4, 100, 300);
    touch("pointermove", 4, 102, 301);
    assert.ok(ui.get().headingUp, "a tap is no drag");
    touch("pointerdown", 5, 200, 300);
    touch("pointermove", 5, 220, 300);
    assert.ok(ui.get().headingUp, "a pinch zooms and keeps it");
    touch("pointerup", 5, 220, 300);
    touch("pointermove", 4, 103, 301);
    assert.ok(ui.get().headingUp, "nor does the finger left over from it, until it drags");
    touch("pointerup", 4, 102, 301);
    touch("pointerdown", 6, 100, 300);
    touch("pointermove", 6, 140, 300);
    assert.ok(!ui.get().headingUp, "a drag ends it");
  } finally {
    ui.set({ headingUp: false });
    globalThis.requestAnimationFrame = raf;
  }
});
