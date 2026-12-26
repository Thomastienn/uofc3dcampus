import assert from "node:assert/strict";
import { test } from "node:test";
import { cutAway } from "./cutAway.ts";

test("the distance leaves a row's line for its end, wherever search put it", () => {
  assert.deepEqual(cutAway("Café · MH floor 02 · 86 m"), { sub: "Café · MH floor 02", away: "86 m" });
  assert.deepEqual(cutAway("Women's washroom · 22 m · ICT · Floor 01"), { sub: "Women's washroom · ICT · Floor 01", away: "22 m" });
  assert.deepEqual(cutAway("Women's washroom · 22 m from ST 140 · ICT"), { sub: "Women's washroom · ICT", away: "22 m", from: "ST 140" });
  assert.deepEqual(cutAway("Café · 5 m from ICT"), { sub: "Café", away: "5 m", from: "ICT" });
  assert.deepEqual(cutAway("Floor 01"), { sub: "Floor 01" });
  assert.deepEqual(cutAway("181 m"), { sub: "", away: "181 m" }); // a car park with nothing else said
});
