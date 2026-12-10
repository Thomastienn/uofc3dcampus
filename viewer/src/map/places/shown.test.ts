import assert from "node:assert/strict";
import { test } from "node:test";
import { pinText, stacks } from "./shown.ts";

const room = (room: string, level: string) => ({ b: "ES", bName: "Earth Sciences", f: `ES-${level}`, level, room });
const water = (name: string) => ({ kind: "water" as const, name, sub: "Drinking water", x: 0, z: 0 });

test("a pin names its room and floor, or how many it holds and their floors", () => {
  assert.equal(pinText([room("162", "01")]), "ES 162 · Floor 01");
  assert.equal(pinText([room("B63", "B1"), room("163", "01"), room("1063", "10")]), "3 in ES · Floors B1–10");
  assert.equal(pinText([room("161", "01"), room("163", "01")]), "2 in ES · Floor 01");
  assert.equal(pinText([water("Fountain")]), "Fountain");
  assert.equal(pinText([water("Fountain"), water("Refill")]), "Fountain +1");
});

test("spots within r of a group's first share its pin, in order", () => {
  const ps = [{ x: 0, z: 0 }, { x: 50, z: 0 }, { x: 3, z: 4 }, { x: 0, z: 6 }];
  assert.deepEqual(stacks(ps, 6), [[0, 2], [1], [3]]);
});
