import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { placeSources } from "../../campus/facts/placeSources.ts";
import { readOn } from "../../campus/facts/sources.ts";
import type { CampusScene } from "../../campus/scene";
import { campusSearch } from "../../search.ts";
import type { PoiRef } from "../../ui/store.ts";
import { loopRef, type Loops } from "./loops.ts";
import { exactSpot } from "./poi.ts";

const { loops, credits }: Loops = JSON.parse(readFileSync(new URL("../../../../data/loops.json", import.meta.url), "utf8"));

test("a loop is found by name, with its length, line and a point on it", () => {
  const s = campusSearch({ buildings: () => [], current: null } as unknown as CampusScene, () => ({ x: 0, z: 0 }));
  s.add(loops.map(loopRef));
  for (const l of loops) {
    const hit = s.search(l.name)[0] as PoiRef;
    assert.equal(hit.name, l.name);
    assert.equal(hit.sub, `Walking and running loop · ${l.km} km long`);
    assert.equal(hit.path, l.path);
    assert.ok(l.path.some(([x, z]) => x === hit.x && z === hit.z));
    assert.ok(!exactSpot(hit), "no I'm here: it is kilometres long");
  }
  assert.equal(s.search("running loop").length, loops.length);
});

test("its card names the source and the day it was read", () => {
  const [row, ...more] = placeSources(loopRef(loops[0]), { credits, facts: null, dining: null, bookable: null, open: { state: "unknown" } });
  assert.deepEqual([row.source, row.date, more.length], ["University of Calgary Geospatial Services (ArcGIS)", readOn(credits[0].read!), 0]);
});
