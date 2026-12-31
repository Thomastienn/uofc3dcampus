// The files the overlay loads once: a failed fetch is asked again on the next open, and a good one is kept.
import assert from "node:assert/strict";
import { test } from "node:test";
import { loadBookable } from "../booking/bookable.ts";
import { loadCourses } from "../courses/courses.ts";
import { loadParking, loadSeen } from "../map/places/parking/parking.ts";
import { loadPlaces } from "../map/places/places.ts";

const LOADS = { loadBookable, loadCourses, loadParking, loadPlaces, loadSeen }, FILE = { credits: [], items: [], lots: [] };

for (const [name, load] of Object.entries(LOADS)) test(`${name}: a failed fetch is not kept`, async (t) => {
  t.mock.method(console, "warn", () => {});
  let down = true, asked = 0;
  t.mock.method(globalThis, "fetch", async () => { asked++; if (down) throw new TypeError("Failed to fetch"); return Response.json(FILE); });
  assert.equal(await (load() as Promise<unknown>).catch(() => null), null);
  down = false;
  assert.deepEqual(await load(), FILE);
  await load();
  assert.equal(asked, 2);
});
