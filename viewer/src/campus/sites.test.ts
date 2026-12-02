import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { CampusIndex } from "../../../schema/floorplan";
import { siteOf, unnamedSite } from "./sites.ts";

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
