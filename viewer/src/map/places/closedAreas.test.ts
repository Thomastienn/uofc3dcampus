import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import type { Stage } from "../../stage.ts";
import type { Amenities } from "./amenities.ts";
import type { CampusScene } from "../../campus/scene";
import { campusSearch } from "../../search.ts";
import { closedAreas, closedAt, closedRef, hatch, whole } from "./closedAreas.ts";
import { exactSpot } from "./poi.ts";

const square: [number, number][] = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]];

test("a closed area is drawn and found by a tap inside it; once the data no longer lists it, it is gone", () => {
  const scene = new THREE.Scene(), layer = closedAreas({ scene, y: () => 5, redraw() {} } as unknown as Stage), group = scene.children[0];
  const tap = (x: number, z: number) => layer.at(new THREE.Vector3(x, 5, z));
  layer.set([{ note: "Lot 1 closed", ring: square }]);
  assert.equal(group.children.length, 2); // its outline and its hatch
  assert.deepEqual([tap(50, 50)?.name, tap(150, 50), layer.at(null)], ["Lot 1 closed", undefined, undefined]);
  assert.equal(closedAt(50, 50)?.note, "Lot 1 closed");
  layer.set([]);
  assert.deepEqual([group.children.length, tap(50, 50), closedAt(50, 50)], [0, undefined, undefined]);
});

test("search lists an area fenced in pieces once, and two areas with the same note both", () => {
  const piece = { note: "No entry", ring: square, listed: square }, plain = { note: "No entry", ring: square };
  assert.deepEqual(whole([piece, { ...piece }, plain, plain]), [piece, plain, plain]);
});

test("hatch lines stay inside the outline, a notch in it left out", () => {
  const notched: [number, number][] = [[0, 0], [100, 0], [100, 100], [60, 100], [60, 40], [40, 40], [40, 100], [0, 100], [0, 0]];
  const lines = hatch(notched, 10);
  assert.ok(lines.length > 15);
  for (const [x1, z1, x2, z2] of lines) {
    assert.ok(Math.abs(x1 + z1 - x2 - z2) < 1e-9);
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2;
    assert.ok(x >= 0 && x <= 100 && z >= 0 && z <= 100 && !(x > 40 && x < 60 && z > 40), `${x}, ${z}`);
  }
});

test("each area in the data names its card by the source's note, credits the source with a day, and is no exact spot", () => {
  const a: Amenities = JSON.parse(readFileSync(new URL("../../../../data/amenities.json", import.meta.url), "utf8"));
  const layers = JSON.parse(readFileSync(new URL("../../../../data/map_layers.json", import.meta.url), "utf8")).layers;
  // where the fences are known, each fenced piece names the outline it stands in for
  const outlines = new Set(a.closed!.map(({ note, ring, listed }) => JSON.stringify([note, listed ?? ring])));
  assert.deepEqual([...outlines], layers.constructionAreas.features.map((f: { attrs: { Note: string }; path: number[][] }) => JSON.stringify([f.attrs.Note.trim(), f.path])), "run fetch_amenities.py --points");
  for (const ref of a.closed!.map(closedRef)) {
    assert.ok(a.credits.find((c) => c.what === ref.credit)?.read, ref.name);
    assert.equal(exactSpot(ref), false);
  }
});

test("the building going up on Lot 13 is found by its full name, which the source's note only shortens", () => {
  const note = "Lot 13 Closed for TFKB Construction", s = campusSearch({ buildings: () => [], current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene, () => ({ x: 0, z: 0 }));
  s.add([closedRef({ note, ring: [[0, 0], [9, 0], [9, 9], [0, 0]] })]);
  for (const q of ["taylor family kinesiology", "TFKB"]) assert.deepEqual(s.search(q).map((h) => "name" in h && h.name), [note], q);
});
