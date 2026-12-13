import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { CampusIndex } from "../../../schema/floorplan";
import { around, campusAt, CAMPUSES, MAIN, siteOf, unnamedSite } from "./sites.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), "utf8"));

test("the main campus is not named; other campuses are", () => {
  assert.equal(siteOf("MSC"), undefined);
  assert.equal(siteOf(null), undefined);
  assert.equal(siteOf("HRIC"), "Foothills campus");
});

test("a building whose name says its campus is not told twice", () => {
  assert.equal(unnamedSite("HSC", "Health Sciences Centre"), "Foothills campus");
  assert.equal(unnamedSite("DTC", "Downtown Campus"), undefined);
  assert.equal(unnamedSite("GA", "Spy Hill Garage"), undefined);
});

test("every building placed over 1.5 km from the main campus has a campus", () => {
  const { buildings }: { buildings: Record<string, { center: [number, number] }> } = read("layout.json");
  for (const { id } of (read("campus.json") as CampusIndex).buildings) {
    const far = buildings[id] && Math.hypot(...buildings[id].center) > 1200;
    assert.equal(!!siteOf(id), far, id);
  }
});

test("the campuses list the main one first, each once", () => {
  assert.equal(CAMPUSES[0], MAIN);
  assert.deepEqual(CAMPUSES, [MAIN, "Foothills campus", "Spy Hill campus", "Downtown campus", "Rothney Observatory"]);
});

test("around: the middle of the points and the farthest one's distance", () => {
  assert.deepEqual(around([[0, 0], [6, 8]]), { x: 3, z: 4, r: 5 });
  assert.deepEqual(around([[2, 3]]), { x: 2, z: 3, r: 0 });
});

test("campusAt: the campus whose edge is nearest", () => {
  const all = { [MAIN]: { x: 0, z: 0, r: 800 }, far: { x: 0, z: 1400, r: 200 } };
  assert.equal(campusAt(0, 0, all), MAIN);
  assert.equal(campusAt(0, 900, all), MAIN); // nearer the far one's middle, but at the main one's edge
  assert.equal(campusAt(0, 1100, all), "far");
  assert.equal(campusAt(0, 9000, {}), MAIN);
});
