import assert from "node:assert/strict";
import { test } from "node:test";
import { free, steps, type CameraEvent, type Mode } from "./camera.ts";

const MODES: Mode[] = ["map", "flight", "walk", "follow", "drone", "explore"];
const EVENTS: CameraEvent[] = ["look", "arrive", "input", "map", "walk", "follow", "drone", "land", "esc", "explore"];

test("explore has its own camera and always gives the saved map back", () => {
  assert.deepEqual(steps("flight", "explore"), ["explore"]);
  assert.deepEqual(steps("explore", "map"), ["map"]);
  assert.deepEqual(steps("explore", "follow"), ["map", "follow"]);
  assert.deepEqual(steps("explore", "drone"), ["map", "drone"]);
});

test("map flies on look and is back on arrival or input", () => {
  assert.deepEqual(steps("map", "look"), ["flight"]);
  assert.deepEqual(steps("flight", "look"), []); // a new look restarts the flight in place
  assert.deepEqual(steps("flight", "arrive"), ["map"]);
  assert.deepEqual(steps("flight", "input"), ["map"]);
  assert.deepEqual(steps("map", "input"), []);
  for (const m of ["walk", "follow", "drone"] as Mode[]) assert.deepEqual(steps(m, "look"), [], m);
});

test("route views switch among themselves and back to the map", () => {
  assert.deepEqual(steps("map", "walk"), ["walk"]);
  assert.deepEqual(steps("flight", "follow"), ["follow"]);
  assert.deepEqual(steps("walk", "follow"), ["follow"]);
  assert.deepEqual(steps("follow", "walk"), ["walk"]);
  assert.deepEqual(steps("walk", "map"), ["map"]);
  assert.deepEqual(steps("walk", "walk"), []);
  assert.deepEqual(steps("drone", "map"), []); // the map view button does not land the drone
});

test("drone takes off from anywhere and lands on the map; route views go through the map", () => {
  assert.deepEqual(steps("map", "drone"), ["drone"]);
  assert.deepEqual(steps("flight", "drone"), ["drone"]);
  assert.deepEqual(steps("walk", "drone"), ["map", "drone"]);
  assert.deepEqual(steps("drone", "follow"), ["map", "follow"]);
  assert.deepEqual(steps("drone", "land"), ["map"]);
  assert.deepEqual(steps("walk", "land"), []);
  assert.deepEqual(steps("drone", "drone"), []);
});

test("Esc goes back to the map from every other mode, and does nothing on the map", () => {
  for (const m of MODES) assert.deepEqual(steps(m, "esc"), free(m) ? [] : ["map"], m);
});

test("every step is a legal move: never from one saved-camera mode to another except walk and follow", () => {
  const route = (m: Mode) => m === "walk" || m === "follow";
  const legal = (a: Mode, b: Mode) => a !== b && (free(a) || free(b) || (route(a) && route(b)));
  for (const m of MODES) for (const e of EVENTS) {
    let at = m;
    for (const s of steps(m, e)) {
      assert.ok(MODES.includes(s) && legal(at, s), `${m} ${e}: ${at} -> ${s}`);
      at = s;
    }
  }
});
