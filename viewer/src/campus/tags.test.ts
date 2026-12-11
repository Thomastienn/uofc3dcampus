import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { campusTags } from "./tags.ts";
import type { Stage } from "../stage.ts";
import type { CampusScene } from "./scene.ts";

function fakeElement() {
  const classes = new Set<string>();
  let toggles = 0;
  return {
    style: {} as Record<string, string>,
    dataset: {} as Record<string, string>,
    className: "",
    title: "",
    textContent: "",
    setAttribute() {},
    append() {},
    classList: {
      toggle(name: string, force?: boolean) {
        toggles++;
        if (force) classes.add(name);
        else classes.delete(name);
        return classes.has(name);
      },
      add(name: string) { classes.add(name); },
      remove(name: string) { classes.delete(name); },
      contains(name: string) { return classes.has(name); },
    },
    get toggles() { return toggles; },
  };
}

test("campusTags defers controls change zoom work until frame() instead of mutating DOM inside pointermove", () => {
  const prevDoc = globalThis.document;
  const made: ReturnType<typeof fakeElement>[] = [];
  (globalThis as unknown as { document: unknown }).document = {
    createElement: () => {
      const e = fakeElement();
      made.push(e);
      return e;
    },
  };
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 1, 20000);
    camera.position.set(0, 600, 0);
    const changeListeners: (() => void)[] = [];
    const st = {
      scene,
      camera,
      controls: { addEventListener: (t: string, f: () => void) => t === "change" && changeListeners.push(f) },
      y: () => 0,
      redraw: () => {},
    } as unknown as Stage;
    const campus = { current: null, floors: [], y: () => 0, floor: () => undefined } as unknown as CampusScene;

    const tags = campusTags(st, campus, { hit: () => null }); // no tints: they fetch and poll

    tags.building({ id: "MS", ids: ["MS"], names: ["Math Sciences"], file: "MS.json", floors: [] },
      { center: [0, 0], size: [40, 40], status: "placed", component: 0, residualM: 0, nObs: 0, floors: {} }, 20);
    const bTag = made[made.length - 2]; // tag div (before .name span)
    const before = bTag.toggles;

    // Move camera close (< 400 m) and emit controls change (simulating pointermove)
    camera.position.set(0, 100, 0);
    for (const f of changeListeners) f();
    assert.equal(bTag.toggles, before, "controls change must not mutate building tag classes synchronously");

    // Flushing once in frame() (prerender) applies .named
    tags.frame();
    assert.equal(bTag.toggles, before + 1);
    assert.equal(bTag.classList.contains("named"), true);

    // Subsequent frame() with no camera move does no work
    tags.frame();
    assert.equal(bTag.toggles, before + 1);
  } finally {
    (globalThis as unknown as { document: unknown }).document = prevDoc;
  }
});
