import assert from "node:assert/strict";
import { test } from "node:test";
import { firstOf, roomHint } from "./hints.ts";

test("a list's hint names the first and counts the rest", () => {
  assert.equal(firstOf(["Department of Computer Science, main office", "Nickle Galleries"]), "Department of Computer Science, 1 more");
  assert.equal(firstOf(["Nickle Galleries"]), "Nickle Galleries");
  assert.equal(firstOf([]), undefined);
});

test("a classroom's hint says what it has, and nothing when it has nothing", () => {
  assert.equal(roomHint([["Podium", "Standard Podium"], ["Projectors", "1"], ["Projector screens", "2"], ["Whiteboards", "0"], ["TV carts", "2"], ["Speakers", "Yes"]]),
    "1 projector, 2 projector screens, 2 TV carts, speakers");
  assert.equal(roomHint([["Chair type", "Movable"], ["Tiered", "No"]]), "Movable chairs");
  assert.equal(roomHint([["Windows", "No"], ["Window coverings", "N/A"], ["Door opener", "None"]]), undefined);
});

test("wheelchair access is said when known, a lack of it too", () => {
  const at = (front: string, back: string) => roomHint([["Wheelchair access, front", front], ["Wheelchair access, back", back], ["Doors", "1"]]);
  assert.equal(at("Access in room", "Access in room"), "Wheelchair access, 1 door");
  assert.equal(at("Access in room", "No access"), "Wheelchair access, front only, 1 door");
  assert.equal(at("Access in room", "Perceived access"), "Wheelchair access, front, 1 door");
  assert.equal(at("No access", "No Access"), "No wheelchair access, 1 door");
});
