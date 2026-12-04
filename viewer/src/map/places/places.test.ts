import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { isPlace, placeRef, type Place, type Places } from "./places.ts";

const place = (o: Partial<Place>): Place => ({ id: "a-w", name: "A&W", kind: "food", b: "MSC", floorId: "MSC/F02", room: null, x: 0, z: 0, precision: "point", ...o });

test("placeRef says what is known about where it is", () => {
  assert.equal(placeRef(place({})).sub, "Food · MSC floor 02");
  assert.equal(placeRef(place({})).floorId, "MSC/F02");
  assert.equal(placeRef(place({ kind: "shop", room: "155", precision: "room" })).sub, "Shop · MSC floor 02, room 155");
  assert.equal(placeRef(place({ kind: "cafe", b: "HRIC", floorId: "HRIC/FG1" })).sub, "Café · Foothills campus · HRIC floor G1");
  assert.equal(placeRef(place({ kind: "gym", b: "KNA", floorId: "KNA/FB1", precision: "building" })).sub, "Fitness and recreation · KNA floor B1 · exact spot not known");
  assert.equal(placeRef(place({ kind: "cafe", b: "EDC", floorId: null, precision: "building" })).sub, "Café · EDC · floor and exact spot not known");
  assert.equal(placeRef(place({ b: "ENE", floorId: null })).sub, "Food · ENE · floor not known");
  const r = placeRef(place({ b: null, floorId: null }));
  assert.equal(r.sub, "Food · floor not known");
  assert.equal(r.floorId, undefined);
});

test("every place in data/places.json is a place on a floor campus.json has, or on none", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8"));
  const floors = new Map<string, string>(read("campus.json").buildings.flatMap((b: { floors: { id: string; level: string }[] }) => b.floors.map((f) => [f.id, f.level])));
  for (const p of (read("places.json") as Places).places) {
    const r = placeRef(p);
    assert.ok(isPlace(r), p.name);
    if (p.floorId) assert.ok(r.sub.includes(`floor ${floors.get(p.floorId)}`), `${p.name}: ${r.sub}`);
  }
});
