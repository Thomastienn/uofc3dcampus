import assert from "node:assert/strict";
import { test } from "node:test";
import type { Tags } from "../../campus/tags.ts";
import type { campusSearch } from "../../search.ts";
import type { PoiRef } from "../../ui/store.ts";
import { loadSources } from "./sources.ts";

test("stops, stations and car parks are searched and tagged from marks.json; a missing file fails nothing", async () => {
  const marks = {
    stops: [{ x: 10, z: 0, turn: 0, name: "Craigie Hall", ref: "5408", routes: "9, 20", shelter: true, bench: true }],
    stations: [{ x: 500, z: 0, name: "University station" }],
    lots: [{ x: -600, z: 0, name: "Lot 10" }],
  };
  const files: Record<string, unknown> = { "/marks.json": marks };
  // every other file is missing, as on a checkout with no data: each warns and the rest go on
  Object.assign(globalThis, { fetch: async (url: string) => ({ json: async () => files[url] ?? Promise.reject(new Error(`no ${url}`)) }) });
  const warn = console.warn;
  console.warn = () => {};
  try {
    const found: PoiRef[] = [], tagged: unknown[] = [];
    const search = { add: (ps: PoiRef[]) => found.push(...ps), setAmenities() {}, setInside() {}, setOsm() {}, setNeeds() {} } as unknown as ReturnType<typeof campusSearch>;
    const tags = { marks: (m: unknown) => tagged.push(m), amenities() {} } as unknown as Tags;
    await loadSources(search, tags, () => {});
    assert.deepEqual(found.map((p) => [p.kind, p.name, p.sub]), [["stop", "Craigie Hall", "Bus stop 5408 · Routes 9, 20"], ["station", "University station", "Train station"], ["lot", "Lot 10", "Parking"]]);
    assert.deepEqual(tagged, [marks], "tagged as searched");

    delete files["/marks.json"]; // a bake older than the file
    found.length = tagged.length = 0;
    await loadSources(search, tags, () => {});
    assert.deepEqual([found, tagged], [[], []]);
  } finally {
    console.warn = warn;
  }
});
