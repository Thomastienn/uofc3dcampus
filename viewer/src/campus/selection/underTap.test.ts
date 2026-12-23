import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { Floor, Point } from "../../../../schema/floorplan";
import type { Stage } from "../../stage.ts";
import { floorAreas } from "../building.ts";
import type { CampusScene } from "../scene.ts";
import { floorUnder, readArea, stands, underTap } from "./underTap.ts";

const sq = (x0: number, y0: number, x1: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
/** Page 1 pt = 0.5 m, 10 m east: a corridor (z 0..5) north of room 1 (z 5..15), a closet in the room, an unlabelled space beside it. */
const floor = {
  id: "MS/F02",
  spaces: [
    { id: "s0", label: "1", kind: "room", polygon: sq(0, 10, 40, 30) },
    { id: "s1", label: "1Z", kind: "corridor", polygon: sq(0, 0, 60, 10) },
    { id: "s2", label: "1A", kind: "unknown", polygon: sq(0, 20, 10, 30) },
    { id: "s3", label: null, kind: "room", polygon: sq(40, 10, 60, 30) },
  ],
  features: [{ kind: "floor_outline", shapeIds: ["p0"] }],
  primitives: [{ id: "p0", kind: "path", commands: [["M", -2, -2], ["L", 62, -2], ["L", 62, 32], ["L", -2, 32], ["Z"]] }],
} as unknown as Floor;
const areas = floorAreas(floor, { mpp: 0.5, origin: [10, 0] }).map(readArea);
const down = (x: number, z: number, y = 50) => new THREE.Ray(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0));

test("a point picks the smallest labelled space around it; corridors, unlabelled spaces and wall gaps have no id", () => {
  const id = (x: number, z: number) => { const h = floorUnder(down(x, z), [{ f: { areas }, y: 5 }]); return h && (h.area.id ?? "-"); };
  assert.deepEqual([id(25, 8), id(12, 12), id(25, 2), id(35, 8), id(9.5, 8), id(60, 8)], ["s0", "s2", "-", "-", "-", null]);
});

test("the floor the ray meets first counts, whatever the order", () => {
  const low = { areas }, high = { areas }, ray = down(25, 8);
  assert.equal(floorUnder(ray, [{ f: low, y: 0 }, { f: high, y: 5 }])!.f, high);
  assert.equal(floorUnder(ray, [{ f: high, y: 5 }, { f: low, y: 0 }])!.t, 45);
  assert.equal(floorUnder(ray, [{ f: high, y: 60 }]), null, "behind the camera");
});

/** Camera over (25, 8) m looking down at 45 degrees to the north; a 400 px square view. */
function scene({ shown = true, open = true, model = (_: THREE.Ray, __: number): string | undefined => undefined } = {}) {
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 1000);
  camera.position.set(25, 45, 48);
  camera.lookAt(25, 5, 8);
  camera.updateMatrixWorld();
  const f = { id: "MS/F02", areas, group: { visible: true }, rooms: [["1", 0, 0, "s0"], ["1A", 0, 0, "s2"]], tags: open ? { visible: shown } : undefined };
  const ms = { id: "MS", group: { visible: true }, floors: [f] }, ti = { id: "TI", group: { visible: false }, floors: [] };
  const campus = { current: open ? ms : null, buildings: () => [ms, ti], get: (id: string) => ({ MS: ms, TI: ti })[id], buildingOf: () => ms, y: () => 5 };
  const st = { camera, renderer: { domElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }) } } };
  const hit = underTap(st as unknown as Stage, campus as unknown as CampusScene, { visible: () => !open, pick: model });
  /** The click that lands on floor point x, z at height y. */
  const tap = (x: number, z: number, y = 5) => {
    const p = new THREE.Vector3(x, y, z).project(camera);
    const { room, id } = hit({ clientX: (p.x + 1) * 200, clientY: (1 - p.y) * 200 } as MouseEvent);
    return room ? room[2][0] : id;
  };
  return { tap, hit };
}

test("with a floor shown a tap picks its rooms, on their walls too; its corridor and the ground around it are a miss", () => {
  const { tap } = scene();
  assert.equal(tap(25, 8), "1");
  assert.equal(tap(25, 5.1, 6), "1", "the wall's inner face: the floor behind it is the corridor's");
  assert.equal(tap(25, 2), null);
  assert.equal(tap(25, -15), null);
});

test("a model in front of the open floor wins, one behind it does not; a model of no building is a miss", () => {
  const at = (d: number, code = "TI") => scene({ model: (_, far) => (d < far ? code : undefined) }).tap;
  assert.equal(at(10)(25, 8), "TI");
  assert.equal(at(500)(25, 2), null, "behind the corridor");
  assert.equal(at(500)(25, 8), "1");
  assert.equal(at(10, "ART_SPIRE")(25, 8), null);
});

test("the open building with no floor shown picks itself, not the building behind it", () => {
  assert.equal(scene({ shown: false, model: (_, far) => (500 < far ? "TI" : undefined) }).tap(25, 2), "MS");
});

test("with no building open a tap just beside one picks it; with one open it does not", () => {
  /** A building right of x = 200 px. */
  const model = (r: THREE.Ray) => (r.direction.x > 0.0001 ? "TI" : undefined);
  const click = (o: boolean, clientX: number) => scene({ open: o, model }).hit({ clientX, clientY: 20 } as MouseEvent).id;
  assert.deepEqual([click(false, 210), click(false, 194), click(false, 190), click(true, 194)], ["TI", "TI", null, null]);
});

test("a tap on a model of no building says which one, a building close beside it or not; a tap beside that model does not", () => {
  /** Art left of x = 200 px, then a building from x = 200 px, or nothing. */
  const at = (clientX: number, right?: string) =>
    scene({ open: false, model: (r) => (r.direction.x > 0.0001 ? right : "ART_SPIRE") }).hit({ clientX, clientY: 20 } as MouseEvent);
  assert.deepEqual(at(150), { id: null, model: "ART_SPIRE" });
  assert.deepEqual(at(194, "TI"), { id: "TI", model: "ART_SPIRE" });
  assert.deepEqual(at(210, "TI"), { id: "TI" });
  assert.equal(at(206).model, undefined, "6 px off the art");
});

test("an open building's outside is there to tap up to its topmost floor, beside the plan up to the plan's walls", () => {
  const at = (x: number, y: number, z = 8) => stands(new THREE.Vector3(x, y, z), [{ f: { areas }, y: 5 }]); // the plate ends at x = 9
  assert.deepEqual([at(12, 4), at(12, 5.5), at(8.5, 6), at(8.5, 7), at(0, 1)], [true, false, true, false, false]);
  const low = [{ x: -20, z: -20 }, { x: 60, z: -20 }, { x: 60, z: 60 }, { x: -20, z: 60 }].map((p): Point => [p.x, p.z]);
  assert.ok(stands(new THREE.Vector3(8.5, 6, 8), [{ f: { areas }, y: 5 }, { f: { areas: [{ ring: [...low, low[0]] }] }, y: 0 }]), "a tower's wall over a wider lower floor");
});
