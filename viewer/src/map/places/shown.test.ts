import assert from "node:assert/strict";
import { test } from "node:test";
import { chipText, declutter, nameless, stacks } from "./shown.ts";

const room = (room: string, level: string) => ({ b: "ES", bName: "Earth Sciences", f: `ES-${level}`, level, room });
const water = (name: string) => ({ kind: "water" as const, name, sub: "Drinking water", x: 0, z: 0 });

test("a chip names its room and floor, or its place", () => {
  assert.deepEqual(chipText(room("162", "01")), ["ES 162", "01"]);
  assert.deepEqual(chipText(water("Fountain")), ["Fountain"]);
  const club = (name: string) => chipText({ ...water(name), kind: "club" });
  assert.deepEqual([club("Women in Science and Engineering (WISE)"), club("Kula Ring (anthropology club)")], [["WISE"], ["Kula Ring (anthropology club)"]]);
});

test("spots within r of a group's first share its pin, in order", () => {
  const ps = [{ x: 0, z: 0 }, { x: 50, z: 0 }, { x: 3, z: 4 }, { x: 0, z: 6 }];
  assert.deepEqual(stacks(ps, 6), [[0, 2], [1], [3]]);
});

test("a pin whose chips would cover one placed before it folds; off-screen pins stay open", () => {
  const p = (x: number, y: number) => ({ x, y, w: 100, h: 44 });
  assert.deepEqual(declutter([p(0, 100), p(50, 120), p(300, 100), null, p(300, 300)]), [false, true, false, false, false]);
});

test("a tower of chips folds even with nothing under it", () => {
  assert.deepEqual(declutter([{ x: 100, y: 400, w: 90, h: 264, tall: true }, { x: 300, y: 400, w: 90, h: 44 }]), [true, false]);
});

test("among many pins only the first keep their names, the rest once the camera is near", () => {
  assert.deepEqual([nameless(0, 200, 1, 400), nameless(0, 200, 7, 400), nameless(50, 200, 1, 400), nameless(50, 200, 7, 90), nameless(30, 40, 1, 400)], [false, true, true, false, false]);
  assert.deepEqual(declutter([{ x: 0, y: 100, w: 90, h: 44, nameless: true }, { x: 60, y: 100, w: 60, h: 44 }]), [true, false]);
});
