import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { findPlaces, isPlace, kindsOf, placeRef, type Place, type Places } from "./places.ts";

const place = (o: Partial<Place>): Place => ({ name: "A&W", kind: "food", b: "MSC", floorId: "MSC/F02", room: null, x: 0, z: 0, precision: "point", ...o });

test("kindsOf: category words, plurals, accents and starts of words", () => {
  assert.deepEqual(kindsOf("Food"), ["food", "cafe"]);
  assert.deepEqual(kindsOf("coffee"), ["cafe"]);
  assert.deepEqual(kindsOf("Café"), ["cafe"]);
  assert.deepEqual(kindsOf("ATMs"), ["atm"]);
  assert.deepEqual(kindsOf("bank"), ["atm"]);
  assert.deepEqual(kindsOf("gym"), ["gym"]);
  assert.deepEqual(kindsOf("shops"), ["shop"]);
  assert.deepEqual(kindsOf("vend"), ["vending"]);
  assert.deepEqual(kindsOf("resid"), ["residence"]);
  assert.deepEqual(kindsOf("at"), []);
  assert.deepEqual(kindsOf("tim hortons"), []);
});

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

test("findPlaces: category and name matches, nearest first with distance", () => {
  const all = [
    placeRef(place({ name: "Carl's Jr.", x: 50 })),
    placeRef(place({ name: "Stör", kind: "shop", x: 20 })),
    placeRef(place({ name: "Campus Food Bank", kind: "service", x: 30 })),
    placeRef(place({ name: "BMO ATM", kind: "atm", x: 5 })),
  ];
  const names = (q: string) => findPlaces(all, q, [0, 0]).map((p) => p.name);
  assert.deepEqual(names("bank"), ["BMO ATM", "Campus Food Bank"]);
  assert.deepEqual(names("carls"), ["Carl's Jr."]);
  assert.deepEqual(names("stor"), ["Stör"]);
  assert.deepEqual(names(" "), []);
  assert.equal(findPlaces(all, "atm", [0, 0])[0].sub, "ATM or bank · MSC floor 02 · 5 m");
});

test("findPlaces keeps a far name match beside a full category", () => {
  const cafes = Array.from({ length: 12 }, (_, i) => placeRef(place({ name: `Cafe ${i}`, kind: "cafe", x: i })));
  const far = placeRef(place({ name: "Coffee Company", kind: "cafe", x: 900 }));
  assert.equal(findPlaces([...cafes, far], "coffee", [0, 0]).at(-1)!.name, "Coffee Company");
});

test("every place in data/places.json is a place on a floor campus.json has, or on none", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), "utf8"));
  const floors = new Map<string, string>(read("campus.json").buildings.flatMap((b: { floors: { id: string; level: string }[] }) => b.floors.map((f) => [f.id, f.level])));
  for (const p of (read("places.json") as Places).places) {
    const r = placeRef(p);
    assert.ok(isPlace(r), p.name);
    if (p.floorId) assert.ok(r.sub.includes(`floor ${floors.get(p.floorId)}`), `${p.name}: ${r.sub}`);
  }
});
