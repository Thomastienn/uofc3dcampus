import assert from "node:assert/strict";
import { test } from "node:test";
import { camHash, camOffset, findFloor, readCam, readOff, viewOf } from "./link.ts";

test("#cam reads 3 to 5 numbers, pitch and bearing defaulting to a look()'s; junk gives none", () => {
  assert.deepEqual(readCam("#cam=10,-20,300,60,90"), { x: 10, z: -20, dist: 300, pitch: 60, bearing: 90 });
  assert.deepEqual(readCam("#cam=1,2,50"), { x: 1, z: 2, dist: 50, pitch: 52, bearing: 0 });
  assert.equal(readCam(""), null);
  assert.equal(readCam("#cam=1,2"), null);
  assert.equal(readCam("#cam=1,x,50"), null);
  assert.equal(readCam("#cam=1,2,0"), null);
});

test("bearing 0 looks north (camera to the south, +z), 90 looks east; viewOf inverts camOffset", () => {
  const [x, , z] = camOffset({ x: 0, z: 0, dist: 100, pitch: 0, bearing: 0 });
  assert.ok(Math.abs(x) < 1e-9 && Math.abs(z - 100) < 1e-9);
  const [ex] = camOffset({ x: 0, z: 0, dist: 100, pitch: 0, bearing: 90 });
  assert.ok(Math.abs(ex + 100) < 1e-9);
  const v = { x: 12.5, z: -40, dist: 250, pitch: 35, bearing: 300 };
  const [dx, dy, dz] = camOffset(v);
  assert.deepEqual(viewOf({ x: 12.5, z: -40 }, { x: 12.5 + dx, y: 7 + dy, z: -40 + dz }, 7), v);
  assert.equal(camHash(v), "#cam=12.5,-40,250,35,300");
});

test("?off names kinds or whole groups; unknown names are listed", () => {
  const groups = { layers: ["ground", "shells"], labels: ["room", "stop"], models: ["trees"] };
  const r = readOff("?quality=low&off=shells, labels,nope", groups);
  assert.deepEqual(r.off, { layers: ["shells"], labels: ["room", "stop"], models: [] });
  assert.deepEqual(r.unknown, ["nope"]);
  assert.deepEqual(readOff("?dev", groups).off, { layers: [], labels: [], models: [] });
});

test("?floor finds a floor by id, its end or level, numbers loosely", () => {
  const fs = [{ id: "MS/F01", level: "01" }, { id: "MS/F02", level: "02" }, { id: "ST/B1", level: "B1" }];
  assert.equal(findFloor(fs, "2")?.id, "MS/F02");
  assert.equal(findFloor(fs, "f01")?.id, "MS/F01");
  assert.equal(findFloor(fs, "MS/F02")?.id, "MS/F02");
  assert.equal(findFloor(fs, "b1")?.id, "ST/B1");
  assert.equal(findFloor(fs, "7"), undefined);
  assert.equal(findFloor(fs, "x"), undefined);
});
