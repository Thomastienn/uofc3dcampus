import assert from "node:assert/strict";
import test from "node:test";
import { capacity, classroomRows, point, typeLabel } from "./roomFacts.ts";

test("type: the Classroom Search Tool's words first, then Astra's code in words; OTHR and none say nothing", () => {
  assert.equal(typeLabel({ type: "LCTR", classroom: { roomType: "Lecture Theatre" } }), "Lecture Theatre");
  assert.equal(typeLabel({ type: "CLAS" }), "Classroom");
  assert.equal(typeLabel({ type: "COMPUTER LAB" }), "Computer lab");
  assert.equal(typeLabel({ type: "OTHR" }), undefined);
  assert.equal(typeLabel({ type: "" }), undefined);
});

test("capacity: Astra's, else the Classroom Search Tool's, never 0", () => {
  assert.equal(capacity({ cap: 40, classroom: { capacity: 38 } }), 40);
  assert.equal(capacity({ classroom: { capacity: 38 } }), 38);
  assert.equal(capacity({ cap: 0 }), undefined);
});

test("classroom rows: grouped, empty fields left out, unknown fields kept under Other", () => {
  const rows = classroomRows({
    room: "AB 617", url: "u", capacity: 21, roomType: "Seminar", deskType: "Fixed Tablet Arm", tiered: "No", category: "",
    deskTypeNorm: "fixed tablet arm",
    other: { roomNumber: "617", deskCount: "9", projectorCount: "0", stairs: "No", newThing: "Yes" },
  });
  assert.deepEqual(rows, [
    ["Seating", [["Desk type", "Fixed Tablet Arm"], ["Desks", "9"], ["Tiered", "No"]]],
    ["Teaching", [["Projectors", "0"]]],
    ["Access", [["Stairs", "No"]]],
    ["Other", [["New thing", "Yes"]]],
  ]);
});

test("a row is there, not there, not certain or a description, and keeps the words that say more", () => {
  const at = (label: string, v: string) => point([label, v]);
  assert.deepEqual(at("Doors", "1"), { has: true, say: "1 door" });
  assert.deepEqual(at("Elevator access", "Yes"), { has: true, say: "Elevator access", more: undefined });
  assert.deepEqual(at("Stairs", "Yes with rail"), { has: true, say: "Stairs", more: "with rail" });
  assert.deepEqual(at("Wheelchair access, back", "Access vis another level"), { has: true, say: "Wheelchair access, back", more: "vis another level" });
  assert.deepEqual(at("Podium", "Standard Podium"), { has: true, say: "Podium", more: "standard" });
  for (const no of ["No", "None", "0", "No Access", "No Accessible Desks"]) assert.equal(at("Ramp", no).has, false, no);
  assert.deepEqual(at("Window coverings", "N/A"), { has: false, say: "Window coverings", more: "N/A" });
  for (const unsure of ["Unsure/Maybe", "Perceived access"]) assert.deepEqual(at("Ramp", unsure), { has: null, say: "Ramp", more: unsure });
  for (const words of ["Fixed Tablet Arm", "Node - Chair w/ Tablet Arm", "Non-Centrally Scheduled Room"]) assert.deepEqual(at("Desk type", words), { has: undefined, say: "Desk type", more: words });
});
