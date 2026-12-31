import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { tagLayer } from "./tagLayer.ts";

/** A 20 x 10 px tag whose element counts the writes to its style, laid out as the browser would. */
function tag(className: string, x: number, y: number, z: number) {
  const el = {
    className, dataset: {}, parentNode: null as unknown, writes: 0,
    style: null! as Record<string, string>,
    classList: { contains: (c: string) => el.className.split(" ").includes(c) },
    matches: () => /poi|room|route-locked/.test(el.className),
    getBoundingClientRect() {
      const [, tx, ty] = /translate\(([\d.]+)px, ([\d.]+)px/.exec(el.style.transform)!.map(Number);
      return { left: tx - 10, right: tx + 10, top: ty - 5, bottom: ty + 5 };
    },
  };
  el.style = new Proxy({ display: "", visibility: "", transform: "", zIndex: "" }, { set: (o, k, v) => (((o as Record<string, string>)[k as string] = v), el.writes++, true) });
  const o = Object.assign(new THREE.Object3D(), { isCSS2DObject: true, element: el });
  o.position.set(x, y, z);
  return { el, o: o as unknown as CSS2DObject };
}

/** The browser's part: what is watched is reported once the frame is laid out. */
let watched: { target: unknown }[] = [], report = (_: unknown[]) => {};
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
  constructor(f: (e: unknown[]) => void) { report = f; }
  observe(target: unknown) { watched.push({ target }); }
  unobserve() {}
  disconnect() {}
};

function layer(size = () => 1) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(90, 2, 1, 1000);
  const dom = { style: { setProperty() {} }, appendChild: (e: { parentNode: unknown }) => void (e.parentNode = dom) };
  const draw = tagLayer({ domElement: dom, getSize: () => ({ width: 200, height: 100 }) } as unknown as CSS2DRenderer, scene, 0, size);
  return { scene, camera, frame: () => (scene.updateMatrixWorld(), draw(camera), report(watched.splice(0))) };
}
const seen = (...tags: ReturnType<typeof tag>[]) => tags.map(({ el }) => !!el.parentNode && el.style.display === "" && el.style.visibility === "");

test("tags are placed with the nearest on top; one that hides, by itself, with its group or leaving the scene, goes", () => {
  const { scene, frame } = layer(), group = new THREE.Group();
  const far = tag("tag", 0, 0, -100), near = tag("tag", 10, 0, -10), behind = tag("tag", 0, 0, 50);
  scene.add(far.o, group, behind.o);
  group.add(near.o);
  frame();
  assert.deepEqual(seen(far, near, behind), [true, true, false]);
  assert.ok(+near.el.style.zIndex > +far.el.style.zIndex);
  assert.equal(far.el.style.transform, "translate(-50%, -50%) translate(100px, 50px)");
  assert.equal(near.el.style.transform, "translate(-50%, -50%) translate(150px, 50px)");
  const before = near.el.writes + far.el.writes;
  frame();
  assert.equal(near.el.writes + far.el.writes, before, "nothing moved: nothing written");
  group.visible = false;
  frame();
  assert.deepEqual(seen(far, near), [true, false]);
  group.visible = true;
  frame();
  assert.deepEqual(seen(far, near), [true, true]);
  group.removeFromParent();
  frame();
  assert.deepEqual(seen(far, near), [true, false]);
});

test("a tag in the way of a more important one is covered, from its first frame, until the camera parts them", () => {
  const { scene, camera, frame } = layer(), cafe = tag("tag poi place cafe", 0, 0, -100), room = tag("tag room", 1, 0, -90), readout = tag("tag occupancy", 1, 0, -95);
  scene.add(cafe.o, room.o, readout.o);
  frame();
  assert.deepEqual(seen(cafe, room, readout), [true, false, true]);
  camera.position.z = -88.75;
  frame();
  assert.deepEqual(seen(cafe, room, readout), [true, true, true]);
  assert.equal(room.el.style.transform, "translate(-50%, -50%) translate(140px, 50px)");
  cafe.el.className = "tag poi place";
  room.el.className = "tag room picked";
  camera.position.z = 0;
  frame();
  assert.deepEqual(seen(cafe, room), [false, true], "picked: it goes first");
});

test("a route's warning at a door always shows: a place there gives way to it, but for the picked one", () => {
  const { scene, frame } = layer(), cafe = tag("tag poi place cafe", 0, 0, -90), warning = tag("tag route-locked", 1, 0, -100);
  scene.add(cafe.o, warning.o);
  frame();
  assert.deepEqual(seen(cafe, warning), [false, true]);
  cafe.el.className = "tag poi place cafe picked";
  frame();
  assert.deepEqual(seen(cafe, warning), [true, true]);
});

test("as the camera goes about, the nearest tag stays on top and few z-indexes are written", () => {
  const { scene, camera, frame } = layer(), all = Array.from({ length: 40 }, (_, i) => tag("tag", ((i * 37) % 41) - 20, 0, ((i * 23) % 43) - 21));
  scene.add(...all.map((t) => t.o));
  let writes = 0;
  for (const { el } of all) {
    const style = el.style;
    el.style = new Proxy(style, { set: (o, k, v) => ((writes += +(k === "zIndex")), (o[k as string] = v), true) });
  }
  for (let k = 0; k < 300; k++) {
    camera.position.set(60 * Math.sin(k / 50), 8, 60 * Math.cos(k / 50));
    camera.lookAt(0, 0, 0);
    frame();
    const shown = all.filter((t) => seen(t)[0]).sort((a, b) => a.o.position.distanceTo(camera.position) - b.o.position.distanceTo(camera.position));
    assert.ok(shown.length > 20);
    for (let i = 1; i < shown.length; i++) assert.ok(+shown[i - 1].el.style.zIndex > +shown[i].el.style.zIndex, `frame ${k}, tag ${i}`);
  }
  assert.ok(writes < 300 * 8, `${writes} z-indexes written`);
});

test("a new label size is put on every tag, still ones and covered ones too", () => {
  let size = 1;
  const { scene, frame } = layer(() => size), cafe = tag("tag poi place cafe", 0, 0, -100), room = tag("tag room", 1, 0, -90);
  scene.add(cafe.o, room.o);
  frame();
  size = 1.3;
  frame();
  for (const { el } of [cafe, room]) assert.match(el.style.transform, /translate\([\d.]+px, 50px\) scale\(1\.3\)$/);
  assert.deepEqual(seen(cafe, room), [true, false]);
  size = 1;
  frame();
  assert.equal(cafe.el.style.transform, "translate(-50%, -50%) translate(100px, 50px)");
});
