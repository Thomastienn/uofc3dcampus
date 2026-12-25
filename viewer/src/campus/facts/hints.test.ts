import assert from "node:assert/strict";
import { test } from "node:test";
import { firstOf, fit, payHint, roomHint } from "./hints.ts";

test("a list's hint names the first and counts the rest", () => {
  assert.equal(firstOf(["Department of Computer Science, main office", "Nickle Galleries"]), "Department of Computer Science, 1 more");
  assert.equal(firstOf(["Nickle Galleries"]), "Nickle Galleries");
  assert.equal(firstOf([]), undefined);
});

test("a hint shows whole on a phone: a long name is shortened, or left to the list", () => {
  assert.equal(firstOf(["Department of Chemical and Petroleum Engineering, main office", ...Array(12).fill("x")]), "Chemical and Petroleum Engineering, 12 more");
  assert.equal(firstOf(["Storage and processing building for Hazardous Materials collected on all campuses"]), undefined);
  assert.equal(fit(["1 projector", "2 screens", "4 blackboards", "speakers", "podium"]), "1 projector, 2 screens, 4 blackboards, 2 more");
  assert.equal(fit(["402 Collegiate Blvd NW", "rooms and classes"]), "402 Collegiate Blvd NW, rooms and classes");
  assert.equal(fit([]), undefined);
});

test("a classroom's hint says what it has, and nothing when it has nothing", () => {
  assert.equal(roomHint([["Projectors", "1"], ["Projector screens", "2"], ["Whiteboards", "0"], ["TV carts", "2"], ["Speakers", "Yes"], ["Podium", "Standard Podium"]]),
    "1 projector, 2 screens, 2 TV carts, 2 more");
  assert.equal(roomHint([["Chair type", "Movable"], ["Tiered", "No"]]), "Movable chairs");
  assert.equal(roomHint([["Windows", "No"], ["Window coverings", "N/A"], ["Door opener", "None"]]), undefined);
});

test("wheelchair access is said when known, a lack of it too", () => {
  const at = (front: string, back: string) => roomHint([["Wheelchair access, front", front], ["Wheelchair access, back", back], ["Doors", "1"]]);
  assert.equal(at("Access in room", "Access in room"), "Wheelchair access, 1 door");
  assert.equal(at("Access in room", "No access"), "Wheelchair access (front only), 1 door");
  assert.equal(at("Access in room", "Perceived access"), "Wheelchair access (front), 1 door");
  assert.equal(at("No access", "No Access"), "No wheelchair access, 1 door");
});

test("a car park's hint names the ways to pay, never one that is not taken", () => {
  assert.equal(payHint(["Pay stations take Visa or Mastercard.", "A parking app is available.", "No coins."]), "Visa, Mastercard, parking app");
  assert.equal(payHint(["No coins."]), undefined);
});
