import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { forAll, holds, offerSay, opensNext, price, priceRange, type Bank, type LockerTerm, type Lockers } from "./lockers.ts";
import { exactSpot } from "../poi.ts";
import { placeRef, type Places } from "../places.ts";
import { chipText } from "../shown.ts";

const bank = (...rows: Bank["rows"]): Bank => ({ id: "x", name: "X", b: "ST", floorId: "ST/F01", rows });
const TERMS: LockerTerm[] = [{ name: "Spring/Summer", semesters: 1, opens: "04-01", large: 25, small: 20 }, { name: "Fall/Winter", semesters: 2, opens: "08-01", large: 50, small: 40 }];

test("a bank says how many of what size, only as the map gives it, with the doors to draw", () => {
  assert.deepEqual(holds(bank({ count: 48, size: "large", tiers: 2 }, { count: 895, size: "small", tiers: 3 })),
    [{ say: "48 large lockers", doors: 2, size: "large" }, { say: "895 small lockers", doors: 3, size: "small" }]);
  assert.deepEqual(holds(bank({ count: 210, for: "sculpture" }, { count: 56, size: "assorted" }, { count: 54, size: "large, full height" }, { count: 208, size: "small (square)", tiers: 4 })).map(Object.values),
    [["210 lockers for sculpture", undefined, undefined], ["56 lockers, assorted sizes", undefined, undefined], ["54 large lockers, full height", 1, "large"], ["208 small (square) lockers", 4, "small"]]);
});

test("each size has its price for every term", () => {
  assert.deepEqual([price("small", TERMS), price("large", TERMS)], ["$20 Spring/Summer · $40 Fall/Winter", "$25 Spring/Summer · $50 Fall/Winter"]);
  assert.deepEqual([priceRange(["small"], TERMS), priceRange(["small", "large"], TERMS), priceRange(["small"], TERMS.slice(0, 1))], ["$20 to $40", "$20 to $50", "$20"]);
});

test("an offer in capitals is said, not shouted", () => {
  assert.deepEqual(["LOCKERS 1/2 PRICE FOR WINTER 2027!", "Half price for SU members"].map(offerSay), ["Lockers 1/2 price for winter 2027", "Half price for SU members"]);
});

test("a bank kept for some is not said to be for anyone to rent", () => {
  assert.deepEqual([bank({ count: 1 }), { ...bank({ count: 1 }), reserved: "music students" }, bank({ count: 1 }, { count: 1, for: "portfolio" })].map(forAll), [true, false, false]);
});

test("renting opens next on the first of the printed days still ahead", () => {
  assert.deepEqual(opensNext(TERMS, "2026-12-30"), ["Spring/Summer", "Thu, Apr 1"]);
  assert.deepEqual(opensNext(TERMS, "2027-04-01"), ["Spring/Summer", "today"]);
  assert.deepEqual(opensNext(TERMS, "2027-04-02"), ["Fall/Winter", "Sun, Aug 1"]);
  assert.deepEqual(opensNext(TERMS, "2027-08-02"), ["Spring/Summer", "Sat, Apr 1"]);
});

test("every bank of data/lockers.json is a place on its floor, and none is an exact spot", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../../data/${f}`, import.meta.url), "utf8"));
  const { banks, rent, read: day } = read("lockers.json") as Lockers, made = read("places.json") as Places, places = new Map(made.places.map((p) => [p.id, p]));
  assert.ok(banks.length >= 12 && rent.terms.length === 2);
  const same = made.credits.some((c) => c.what === "Locker banks" && c.read === day); // a refresh reads the lockers first, and the places may fail
  for (const b of banks) {
    assert.ok((b.b && b.floorId) || b.why, `${b.name}: nowhere, and no reason`);
    if (!b.b || !same) continue;
    const p = placeRef(places.get(b.id)!);
    assert.equal(p.floorId, b.floorId ?? undefined, b.name);
    assert.equal(exactSpot(p), false, "nobody can say they stand at it");
    if (b.floorId) assert.equal(chipText(p)[0], b.b);
  }
});
