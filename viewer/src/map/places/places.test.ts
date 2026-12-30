import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { holdsSay, heardLongAgo, isPlace, placeRef, tagged, type Place, type Places } from "./places.ts";

const place = (o: Partial<Place>): Place => ({ id: "a-w", name: "A&W", kind: "food", b: "MSC", floorId: "MSC/F02", room: null, x: 0, z: 0, precision: "point", ...o });

test("placeRef says what is known about where it is", () => {
  assert.equal(placeRef(place({})).sub, "Food · MSC floor 02");
  assert.equal(placeRef(place({})).floorId, "MSC/F02");
  assert.equal(placeRef(place({ kind: "club", room: "155", precision: "room", note: "Office" })).sub, "Student club · MSC floor 02, room 155 · Office");
  assert.equal(placeRef(place({ kind: "shop", room: "155", precision: "room" })).sub, "Shop · MSC floor 02, room 155");
  assert.equal(placeRef(place({ kind: "cafe", b: "HRIC", floorId: "HRIC/FG1" })).sub, "Café · Foothills campus · HRIC floor G1");
  assert.equal(placeRef(place({ kind: "gym", b: "KNA", floorId: "KNA/FB1", precision: "building" })).sub, "Fitness and recreation · KNA floor B1 · exact spot not known");
  assert.equal(placeRef(place({ kind: "cafe", b: "EDC", floorId: null, precision: "building" })).sub, "Café · EDC · floor and exact spot not known");
  assert.equal(placeRef(place({ b: "ENE", floorId: null })).sub, "Food · ENE · floor not known");
  const r = placeRef(place({ b: null, floorId: null }));
  assert.equal(r.sub, "Food · floor not known");
  assert.equal(r.floorId, undefined);
});

test("a place only OpenStreetMap has says what it is and who may use it, and claims no floor", () => {
  const osm = place({ kind: "service", name: "Post box", type: "Post box", osm: "n1", b: null, floorId: null });
  assert.equal(placeRef(osm).sub, "Campus service");
  assert.equal(placeRef({ ...osm, name: "Main Garden", kind: "outdoor", type: "Garden", attrs: { access: "private" } }).sub, "Garden · Private");
  assert.equal(placeRef({ ...osm, kind: "emergency", name: "Defibrillator (AED)", type: "Defibrillator (AED)", b: "ST" }).sub, "Emergency equipment · ST · floor not known");
});

test("every place in data/places.json is a place on a floor campus.json has, or on none", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8"));
  const floors = new Map<string, string>(read("campus.json").buildings.flatMap((b: { floors: { id: string; level: string }[] }) => b.floors.map((f) => [f.id, f.level])));
  const { credits, places } = read("places.json") as Places;
  for (const p of places) {
    const r = placeRef(p);
    assert.ok(isPlace(r), p.name);
    assert.ok(credits.some((c) => c.what === r.credit), `${p.name}: no credit ${r.credit}`);
    if (p.floorId) assert.ok(r.sub.includes(`floor ${floors.get(p.floorId)}`), `${p.name}: ${r.sub}`);
  }
});

test("a study spot says its type and seats as the source gives them; only those named by hand are tagged", () => {
  const row = { ROOM: "BI 130Z", NOTES: "Open Area ", CAPACITY: 8, STATUS: "O" };
  const spot = place({ kind: "study", name: "Open Area", b: "BI", floorId: "BI/F01", room: "130Z", precision: "room", picked: false, attrs: row });
  assert.equal(placeRef(spot).sub, "Study spot · 8 seats · BI floor 01, room 130Z");
  assert.equal(placeRef({ ...spot, name: "Arts Student Lounge", attrs: { ...row, CAPACITY: null } }).sub, "Study spot · Open Area · BI floor 01, room 130Z");
  assert.equal(placeRef({ ...spot, attrs: { ...row, CAPACITY: 1 } }).sub, "Study spot · 1 seat · BI floor 01, room 130Z");
  assert.deepEqual([spot, { ...spot, picked: true }, place({})].map(tagged), [false, true, true]);
});

test("a place's note, its hours or whereabouts, comes before where it is", () => {
  const calm = place({ kind: "service", name: "Sensory-friendly room (TFDL 160G)", type: "Calm, quiet space", note: "10:00 to 19:00, days not stated", b: "TFDL", floorId: "TFDL/F01", room: "160G", precision: "room" });
  assert.equal(placeRef(calm).sub, "Calm, quiet space · 10:00 to 19:00, days not stated · TFDL floor 01, room 160G");
});

test("a room for events says how many it holds by set-up, most first, and how old the chart is", () => {
  const cassio = place({ kind: "venue", name: "Cassio A & B", type: "Event room", note: "Rooms 228 and 230", b: "MH", floorId: "MH/F02", room: "228", precision: "room", holds: { made: "2020-06", seats: { classroom: 40, theatre: 100, reception: 130 } } });
  assert.equal(placeRef(cassio).sub, "Event room · Rooms 228 and 230 · MH floor 02, room 228");
  assert.deepEqual(holdsSay(placeRef(cassio).holds!), { most: "Up to 130 people", each: "Standing reception 130, rows of chairs 100, classroom 40", from: "From the event centre’s capacity chart of June 2020." });
  assert.equal(holdsSay({ made: "2020-06", fixed: true, seats: { banquet: 150 } }).each, "Restaurant seating 150");
  assert.equal(tagged(cassio), false);
});

test("every tip names a credit, and a student's word its month", () => {
  const { credits, places } = JSON.parse(readFileSync(new URL("../../../../data/places.json", import.meta.url), "utf8")) as Places;
  const tips = places.flatMap((p) => p.tip ?? []);
  assert.ok(tips.length);
  for (const t of tips) {
    const c = credits.find((x) => x.what === t.source);
    assert.ok(c, t.text);
    assert.equal(/reddit\.com/.test(c.url), !!t.heard, t.text);
  }
});

test("a student's word is old once it is over 2 years old", () => {
  const now = new Date(2026, 11, 29);
  assert.deepEqual(["2023-01", "2024-11", "2024-12", "2026-09"].map((m) => heardLongAgo(m, now)), [true, true, false, false]);
});

test("a place known only by its building says so: a walk there ends at a way in", () => {
  assert.equal(placeRef(place({ b: "EDC", floorId: null, precision: "building" })).within, "EDC");
  assert.equal(placeRef(place({})).within, undefined);
});
