import assert from "node:assert/strict";
import test from "node:test";
import { capacity, classroomRows, typeLabel } from "./roomFacts.ts";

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
