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
  const el = {
    clientWidth: 390, clientHeight: 844, style: {} as Record<string, string>,
    addEventListener: add, removeEventListener: remove, setPointerCapture: () => {}, releasePointerCapture: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
    getRootNode: () => ({ addEventListener: () => {}, removeEventListener: () => {} }),
    ownerDocument: { addEventListener: () => {}, removeEventListener: () => {} },
  };
  const emit = (t: string, e: object) => { for (const f of listeners.get(t) ?? []) f(e); };
  return { el: el as unknown as HTMLElement, emit };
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
    const top = topDown(camera, controls, el);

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
