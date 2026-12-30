import assert from "node:assert/strict";
import { test } from "node:test";
import { firstOf, fit, payHint, roomHint } from "./hints.ts";

test("a list's hint names the first and counts the rest", () => {
  assert.equal(firstOf("Inside", ["Department of Art, main office", "Nickle Galleries"]), "Department of Art, 1 more");
  assert.equal(firstOf("Inside", ["Nickle Galleries"]), "Nickle Galleries");
  assert.equal(firstOf("Inside", []), undefined);
});

test("a title and its hint fit one line of a phone: a long name is shortened, or left to the list", () => {
  assert.equal(firstOf("What’s inside", ["Department of Computer Science, main office", "x"]), "Computer Science, 1 more");
  assert.equal(firstOf("What’s inside", ["Department of Chemical and Petroleum Engineering", "Nickle Galleries"]), "Nickle Galleries, 1 more");
  assert.equal(firstOf("What’s inside", ["Department of Chemical and Petroleum Engineering"]), undefined);
  assert.equal(fit("Access", ["1 elevator", "2 ramps"]), "1 elevator, 2 ramps");
  assert.equal(fit("Accessibility", ["wheelchair accessible", "1 elevator"]), "Wheelchair accessible");
  assert.equal(fit("Accessibility", ["wheelchair accessible in every part"]), undefined);
  assert.equal(fit("Accessibility", []), undefined);
});

test("how many more there are is said where there is room, and never at the cost of a part", () => {
  const has = ["1 projector", "2 screens", "4 blackboards", "speakers"];
  assert.equal(fit("Room", has), "1 projector, 2 screens, 2 more");
  assert.equal(fit("What’s inside", has), "1 projector, 2 screens");
});

test("a classroom's hint says what it has, and nothing when it has nothing", () => {
  assert.equal(roomHint("Room", [["Projectors", "1"], ["Projector screens", "2"], ["Whiteboards", "0"], ["TV carts", "2"], ["Speakers", "Yes"], ["Podium", "Standard Podium"]]),
    "1 projector, 2 screens, 2 TV carts");
  assert.equal(roomHint("Room", [["Chair type", "Movable"], ["Tiered", "No"]]), "Movable chairs");
  assert.equal(roomHint("Room", [["Windows", "No"], ["Window coverings", "N/A"], ["Door opener", "None"]]), undefined);
});

test("wheelchair access is said when known, a lack of it too", () => {
  const at = (front: string, back: string) => roomHint("Access", [["Wheelchair access, front", front], ["Wheelchair access, back", back], ["Doors", "1"]]);
  assert.equal(at("Access in room", "Access in room"), "Wheelchair access, 1 door");
  assert.equal(at("Access in room", "No access"), "Wheelchair, front only, 1 door");
  assert.equal(at("Access in room", "Perceived access"), "Wheelchair, front, 1 door");
  assert.equal(at("No access", "No Access"), "No wheelchair access, 1 door");
});

test("a car park's hint names the ways to pay, never one that is not taken", () => {
  assert.equal(payHint("How to pay", ["Pay stations take Visa or Mastercard.", "A parking app is available.", "No coins."]), "Visa, Mastercard, 1 more");
  assert.equal(payHint("How to pay", ["No coins."]), undefined);
});
