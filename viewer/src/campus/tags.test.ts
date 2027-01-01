import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { campusTags } from "./tags.ts";
import { pointRef, type Amenities } from "../map/places/amenities.ts";
import { searchable } from "../map/places/poi.ts";
import type { Stage } from "../stage.ts";
import type { CampusScene } from "./scene.ts";

function fakeElement() {
  const classes = new Set<string>();
  let toggles = 0;
  return {
    style: { setProperty() {} } as unknown as Record<string, string>,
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

test("a place in a closed building has a tag at its floor's height; its floor open, only the floor's own tag shows", () => {
  const prevDoc = globalThis.document;
  (globalThis as unknown as { document: unknown }).document = { createElement: fakeElement };
  try {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
    const st = { scene, camera, controls: { addEventListener() {} }, y: () => 0, redraw() {} } as unknown as Stage;
    const f = { id: "MFH/F01", tags: undefined as THREE.Group | undefined, rooms: [], prints: [["102A", 3, 4]], group: new THREE.Group() };
    const b = { id: "MFH", floors: [f] };
    const campus = { current: null as typeof b | null, y: () => 5, floor: () => f };
    const tags = campusTags(st, campus as unknown as CampusScene, undefined, { hit: () => null });
    const at = { b: "MFH", floorId: "MFH/F01", x: 1, z: 2, sub: "" };
    tags.places([{ ...at, kind: "cafe", name: "Brew & Blendz" }, { ...at, kind: "study", name: "Eating area" }]);
    const outside = scene.children[0].children;
    assert.equal(outside.length, 1, "seating is tagged on its floor only");
    assert.deepEqual([outside[0].visible, outside[0].position.y], [true, 5.6]);
    campus.current = b;
    tags.rooms(b as never);
    tags.zoom();
    assert.equal(outside[0].visible, false);
    assert.equal(f.tags!.children.length, 3, "two places and a printed number");
    f.tags!.visible = false; // the building open with no floor picked
    tags.zoom();
    assert.equal(outside[0].visible, true);
  } finally {
    (globalThis as unknown as { document: unknown }).document = prevDoc;
  }
});

test("a stair with no number gets its sign, a washroom with none does not", () => {
  const prevDoc = globalThis.document;
  (globalThis as unknown as { document: unknown }).document = { createElement: fakeElement };
  try {
    const st = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), controls: { addEventListener() {} }, y: () => 0, redraw() {} } as unknown as Stage;
    const tags = campusTags(st, { current: null } as unknown as CampusScene, undefined, { hit: () => null });
    const f = { id: "AB/F02", rooms: [], tags: new THREE.Group(), areas: [{ kind: "washroom", ring: [[8, 8], [12, 8], [12, 12], [8, 12]] }] };
    const node = (kind: string, x: number) => ({ id: kind, floorId: f.id, kind, point: [x, x] });
    tags.signs(f as never, { nodes: [node("stair", 1), node("space", 10)], edges: [] } as never);
    assert.deepEqual(f.tags.children.map((o) => [o.position.x, (o as unknown as { element: { title: string } }).element.title]), [[1, "Stairs"]]);
  } finally {
    (globalThis as unknown as { document: unknown }).document = prevDoc;
  }
});

test("an automatic door has no tag over its model until it is picked, and then a pin where the pick puts it; a bike rack has one", () => {
  const prevDoc = globalThis.document;
  (globalThis as unknown as { document: unknown }).document = { createElement: fakeElement };
  try {
    const scene = new THREE.Scene();
    const st = { scene, camera: new THREE.PerspectiveCamera(), controls: { addEventListener() {} }, y: () => 0, redraw() {} } as unknown as Stage;
    const tags = campusTags(st, { current: null } as unknown as CampusScene, undefined, { hit: () => null });
    const door = { kind: "door" as const, x: 1, z: 2, near: "KNA" };
    tags.amenities({ water: [], points: [door, { kind: "bike", x: 5, z: 6 }] } as unknown as Amenities);
    assert.deepEqual(scene.children[0].children.map((o) => [o.position.x, o.visible]), [[5, true]]);
    const p = pointRef(door);
    tags.pin(p, p.name, scene, p.x, 9, p.z);
    assert.equal(scene.children.at(-1)!.position.y, 9);
  } finally {
    (globalThis as unknown as { document: unknown }).document = prevDoc;
  }
});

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

    const tags = campusTags(st, campus, undefined, { hit: () => null }); // no tints: they fetch and poll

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

test("a click on a model with a card gives its place, over a building close beside it; on one with no card (a bridge, a twin search lists once) it does not, but gives the closed area it stands in", () => {
  const prevDoc = globalThis.document;
  (globalThis as unknown as { document: unknown }).document = { createElement: fakeElement, elementFromPoint: () => null };
  try {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(50, 100, 50);
    camera.lookAt(50, 0, 50);
    camera.updateMatrixWorld();
    const renderer = { domElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 2, height: 2 }) } };
    const st = { scene: new THREE.Scene(), camera, renderer, controls: { addEventListener() {} }, y: () => 0, redraw() {} } as unknown as Stage;
    let drawn: { id: string | null; model?: string } = { id: null };
    const tags = campusTags(st, { current: null } as unknown as CampusScene, () => drawn, { hit: () => null });
    const model = (code: string, name: string) => ({ code, name, url: "", centroidLatLon: [51.078, -114.13] as [number, number], heightM: 1, triangles: 1, bytes: 1, approx: false });
    const places = searchable({ stops: [], stations: [], lots: [], trains: [] },
      [model("KA", "Kananaskis Hall"), model("ART_ROCK_E", "The Rock"), model("ART_ROCK_W", "The Rock"), model("BR_ES_MS", "Link")]);
    tags.places(places);
    const tap = (d: typeof drawn) => ((drawn = d), tags.hit({ clientX: 1, clientY: 1 } as MouseEvent));
    assert.deepEqual(tap({ id: null, model: "KA" }), { tag: false, poi: places[0], id: null });
    assert.deepEqual(tap({ id: "TI", model: "ART_ROCK_E" }), { tag: false, poi: places[1], id: null });
    for (const code of ["ART_ROCK_W", "BR_ES_MS"]) {
      assert.deepEqual(tap({ id: null, model: code }), { tag: false, poi: null, id: null });
      assert.deepEqual(tap({ id: "TI", model: code }), { tag: false, poi: null, id: "TI" });
    }
    tags.amenities({ closed: [{ note: "Lot 1 closed", ring: [[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]] }], water: [] } as unknown as Amenities);
    assert.equal(tap({ id: null, model: "BR_ES_MS" }).poi?.name, "Lot 1 closed");
    assert.equal(tap({ id: null, model: "KA" }).poi, places[0]);
    assert.equal(tap({ id: "TI", model: "BR_ES_MS" }).poi, null);
  } finally {
    (globalThis as unknown as { document: unknown }).document = prevDoc;
  }
});

test("a click off every tag gives what is drawn there, and says it was no tag; one on a tag never looks there", () => {
  const prevDoc = globalThis.document;
  let el: unknown = null;
  (globalThis as unknown as { document: unknown }).document = { createElement: fakeElement, elementFromPoint: () => el };
  try {
    const st = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), controls: { addEventListener() {} } } as unknown as Stage;
    const tags = campusTags(st, {} as CampusScene, () => ({ id: "TI" }), { hit: () => null }), click = {} as MouseEvent;
    assert.deepEqual(tags.hit(click), { tag: false, poi: null, id: "TI" });
    const tag = (id?: string) => ({ closest: () => ({ dataset: { id } }) });
    el = tag("MS");
    assert.deepEqual([tags.hit(click).tag, tags.hit(click).id], [true, "MS"]);
    el = tag(); // the search pin
    assert.deepEqual([tags.hit(click).tag, tags.hit(click).id], [false, null]);
  } finally {
    (globalThis as unknown as { document: unknown }).document = prevDoc;
  }
});
