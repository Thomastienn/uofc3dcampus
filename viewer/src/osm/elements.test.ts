// The layer loses nothing: every element of data/osm_all.json on the grounds can be tapped or opened from one that can, and
// its card has every one of its tags.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { at, campusElements, GROUNDS, hidden, index, shapeOf, type OsmAll, type OsmElement } from "./elements.ts";
import { brief, kind, mapPlace, osmUrl, rows, title } from "./words.ts";

const all: OsmAll = JSON.parse(readFileSync(new URL("../../../data/osm_all.json", import.meta.url), "utf8"));
const layer = index(campusElements(all));

/** On the grounds, worked out apart from elements.ts: a vertex of its own or of a member inside the university's way, in lat/lon. */
const ring = all.elements.find((e) => e.osm === GROUNDS)!.line!.map((p) => p!);
const on = ([lat, lon]: [number, number]) => ring.slice(1).filter((b, i) => {
  const a = ring[i];
  return a[0] > lat !== b[0] > lat && lon < ((b[1] - a[1]) * (lat - a[0])) / (b[0] - a[0]) + a[1];
}).length % 2 === 1;
const grounds = all.elements.filter((e) => [e, ...(e.members ?? [])].some((s) => (s.at && on(s.at)) || s.line?.some((p) => p && on(p))));

/** Every element a tap on some spot lists: tried on each element's own points. */
function tapped() {
  const found = new Set<string>();
  for (const e of layer.elements) {
    if (found.has(e.osm)) continue;
    const [x, z] = e.at ?? e.lines?.[0] ?? [];
    if (x !== undefined) for (const h of at(layer, x, z!, 1)) found.add(h.osm);
  }
  return found;
}

test("every element on the grounds is reached by a tap, or from an element that is, but for the hidden", () => {
  assert.ok(grounds.length > 5000, `${grounds.length} elements on the grounds`);
  const found = tapped();
  // "Part of" of a card leads to the relations it is in
  for (const id of [...found]) for (const [r] of layer.partOf.get(id) ?? []) found.add(r.osm);
  assert.deepEqual(grounds.filter((e) => !found.has(e.osm) && !hidden(e.tags)).map((e) => e.osm), []);
  assert.deepEqual(layer.elements.filter((e) => !found.has(e.osm)).map((e) => e.osm), [], "nor is any of the edge roads out of reach");
});

test("a card has every tag of its element, as OSM has it, and its last edit", () => {
  const raw = new Map(all.elements.map((e) => [e.osm, e]));
  for (const e of layer.elements) {
    const r = raw.get(e.osm)!;
    assert.deepEqual(Object.fromEntries(rows(e.tags).map((x) => [x.key, x.value])), r.tags, e.osm);
    assert.ok(rows(e.tags).every((x) => x.label) && title(e.tags), e.osm);
    assert.deepEqual([e.edited, e.v, e.members?.length], [r.edited, r.v, r.members?.length], e.osm);
  }
});

test("things stacked on one spot are all listed, points first, then lines, then areas from the smallest", () => {
  const stacks = new Map<string, OsmElement[]>();
  for (const e of layer.elements) if (e.at) stacks.set(`${e.at}`, [...(stacks.get(`${e.at}`) ?? []), e]);
  const stack = [...stacks.values()].sort((a, b) => b.length - a.length)[0];
  assert.ok(stack.length > 1, "the data has no stacked points any more");
  const here = at(layer, ...stack[0].at!, 1);
  for (const e of stack) assert.ok(here.includes(e), e.osm);
  const order = here.map((e) => (e.at ? 0 : e.area ? 2 : 1));
  assert.deepEqual(order, [...order].sort());
  assert.ok(here.some((e) => e.osm === GROUNDS), "the grounds are round it");
});

test("a relation's parts here are marked, and every relation has a shape", () => {
  for (const r of layer.elements.filter((e) => e.members)) {
    const s = shapeOf(layer, r);
    assert.ok(s.at.length + s.lines.length, r.osm);
  }
});

test("religious and advertising content is left out by its tags, new on the grounds too", () => {
  for (const tags of [{ amenity: "place_of_worship" }, { landuse: "religious", religion: "x" }, { amenity: "parking", "operator:type": "religious" }, { advertising: "billboard" }, { political_party: "x" }] as Record<string, string>[]) {
    const added = { osm: "n1", at: ring[0], tags, edited: "2027-01-01", v: 1 }, here = (e: typeof added) => campusElements({ ...all, elements: [all.elements.find((x) => x.osm === GROUNDS)!, e] } as OsmAll).elements.some((x) => x.osm === "n1");
    assert.deepEqual([here(added), here({ ...added, tags: { amenity: "bench" } })], [false, true], JSON.stringify(tags));
  }
});

test("what it is comes from its tags alone; one that says nothing shows its raw tag", () => {
  assert.equal(kind({ highway: "footway", emergency: "no" }), "Footpath");
  assert.equal(kind({ emergency: "no", barrier: "lift_gate" }), "Lift gate");
  assert.equal(kind({ type: "route", route: "bus" }), "Bus route");
  assert.equal(kind({ created_by: "JOSM" }), "created_by=JOSM");
  assert.equal(title({ highway: "bus_stop", ref: "5408" }), "Bus stop 5408");
  assert.deepEqual(rows({ "catmp-RoadID": "7", website: "https://a.ca/" }), [
    { key: "catmp-RoadID", label: "catmp-RoadID", value: "7" }, { key: "website", label: "Website", value: "https://a.ca/", href: "https://a.ca/" }]);
  assert.equal(brief({ osm: "r1", edited: "", v: 1, tags: { type: "route", route: "bus", name: "Sunridge", ref: "90" } }), "Bus route 90");
  assert.equal(osmUrl("w4814074"), "https://www.openstreetmap.org/way/4814074");
});

test("an element takes the icon of the app's own place of its kind, the closest one where two would do", () => {
  const of = (tag: string) => { const [k, v] = tag.split("="); return mapPlace({ [k]: v }); };
  assert.deepEqual(["amenity=cafe", "amenity=bicycle_parking", "amenity=parking", "highway=cycleway", "highway=bus_stop", "railway=station", "leisure=pitch", "leisure=garden", "historic=memorial", "building=yes"].map(of),
    ["cafe", "bike", "lot", "bike", "stop", "station", "sport", "outdoor", "art", undefined]);
});
