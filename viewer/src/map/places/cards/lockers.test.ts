import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { forAll, holds,opensNext, prices, type Bank, type LockerTerm, type Lockers } from "./lockers.ts";
import { exactSpot } from "../poi.ts";
import { placeRef, type Places } from "../places.ts";
import { chipText } from "../shown.ts";

const bank = (...rows: Bank["rows"]): Bank => ({ id: "x", name: "X", b: "ST", floorId: "ST/F01", rows });
const TERMS: LockerTerm[] = [{ name: "Spring/Summer", semesters: 1, opens: "04-01", large: 25, small: 20 }, { name: "Fall/Winter", semesters: 2, opens: "08-01", large: 50, small: 40 }];

test("a bank says how many of what size, only as the map gives it", () => {
  assert.deepEqual(holds(bank({ count: 48, size: "large", tiers: 2 }, { count: 895, size: "small", tiers: 3 })), ["48 large lockers, 2-tier", "895 small lockers, 3-tier"]);
  assert.deepEqual(holds(bank({ count: 210, for: "sculpture" }, { count: 56, size: "assorted" }, { count: 54, size: "large, full height" }, { count: 208, size: "small (square)", tiers: 4 })),
    ["210 lockers for sculpture", "56 lockers, assorted sizes", "54 large lockers, full height", "208 small (square) lockers, 4-tier"]);
});

test("the price is of the sizes a bank has, or of both when the map does not say", () => {
  const small = "Small locker: $20 for Spring/Summer, $40 for Fall/Winter", large = "Large locker: $25 for Spring/Summer, $50 for Fall/Winter";
  assert.deepEqual(prices(bank({ count: 1, size: "small (square)" }), TERMS), [small]);
  assert.deepEqual(prices(bank({ count: 1, size: "large, full height" }), TERMS), [large]);
  for (const b of [bank({ count: 1, size: "assorted" }), bank({ count: 1, size: "small" }, { count: 1 })]) assert.deepEqual(prices(b, TERMS), [small, large]);
});

test("a bank kept for some is not said to be for anyone to rent", () => {
  assert.deepEqual([bank({ count: 1 }), { ...bank({ count: 1 }), reserved: "music students" }, bank({ count: 1 }, { count: 1, for: "portfolio" })].map(forAll), [true, false, false]);
});

test("renting opens next on the first of the printed days still ahead", () => {
  assert.equal(opensNext(TERMS, "2026-12-30"), "Renting for Spring/Summer opens Thu, Apr 1");
  assert.equal(opensNext(TERMS, "2027-04-01"), "Renting for Spring/Summer opens today");
  assert.equal(opensNext(TERMS, "2027-04-02"), "Renting for Fall/Winter opens Sun, Aug 1");
  assert.equal(opensNext(TERMS, "2027-08-02"), "Renting for Spring/Summer opens Sat, Apr 1");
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
