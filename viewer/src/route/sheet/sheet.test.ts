import assert from "node:assert/strict";
import { test } from "node:test";
import "../../dev/nodeImports.ts";
import type { P } from "./map.ts";
import { qr } from "./qr.ts";
import { floorSay, turns } from "./words.ts";

const { apart, nameSpot, WIDE } = await import("./map.ts");

/** A code's rows as python-qrcode 8 draws them (level M, bytes), each row's squares as one hex number. */
const V3 = "1fc7e77f,104cf441,1752a15d,175e6a5d,175f375d,10580c41,1fd5557f,1c5000,17c9197c,89e771,18ecf1b0,19b4a3aa,64c6f0c,163c3af1,1cfd017c,11b55392,17c2020c,1f95eef5,1373f114,179ba002,17c171f7,1c011f,1fc83f5c,105c6312,175e3df6,175e4faf,175eacfe,1043017a,1fdf3ef4";
const V6 = "1fc716eee7f,10521901541,175d6cd605d,1753c15115d,174475cb55d,1046b5c5141,1fd5555557f,15b050000,1057281e8ce,103ef666271,15fb74925b0,a1c217439a,fe3a8bb973,13b9401530,b68d5b35b8,1002612119f,65bd0f60a2,1cb3a5815f0,c4c8e2eef5,148f509409a,1566b4d6011,a32d0c4c74,12efdd475b8,131bf05449a,1cec136637f,181f9763638,1c73f4835b0,1719b1202df,156f30f421e,18963511530,19653deee95,1720435405a,1470d2d61f2,1acc44516,1fc2c98355a,104eac5431a,174bbbfbbfd,174c75c9621,1744954f4f8,1044551515d,1fdf395ea30";
const hex = (m: boolean[][] | null) => m?.map((r) => parseInt(r.map(Number).join(""), 2).toString(16)).join();

test("a code has the very squares another encoder gives", () => {
  assert.equal(hex(qr("https://example.ca/?place=MS+211", 2)), V3);
  assert.equal(hex(qr(`https://example.org/?place=${"A".repeat(70)}`, 5)), V6);
});

test("a code picks a mask itself, and a text too long gives none", () => {
  const all = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => hex(qr("https://example.ca/?b=MS", k)));
  assert.ok(all.includes(hex(qr("https://example.ca/?b=MS"))));
  assert.equal(qr("x".repeat(106))?.length, 41);
  assert.equal(qr("x".repeat(107)), null);
});

const names = [{ id: "MS", name: "Mathematical Sciences" }, { id: "HNSC", name: "Hunter Student Commons" }, { id: "SS", name: "Social Sciences" }];
const step = (kind: "walk" | "through" | "enter" | "stair" | "elevator" | "leave" | "arrive", text: string) => ({ kind, text });
const says = (...a: Parameters<typeof turns>) => turns(...a).map((t) => t.text);

test("a way is cut to its turning points, in words a guest knows", () => {
  const way = [step("walk", "Walk about 540 m outside"), step("through", "Go through HNSC, out by the main entrance"), step("walk", "Walk about 30 m outside"), step("enter", "Enter SS on the northeast side"),
    step("elevator", "Take the elevator up 13 floors to floor 13"), step("arrive", "Arrive at SS 1339")];
  assert.deepEqual(says(way, "SS", names, "13"), ["Walk 540 m", "Through Hunter Student Commons", "Use the northeast door", "Elevator to floor 13"]);
  assert.deepEqual(says(way.slice(0, 1), "SS", names), ["Walk 540 m"]);
});

test("other buildings, stairs and the main door", () => {
  assert.deepEqual(says([step("enter", "Enter MS on the north side"), step("stair", "Take the stairs down 1 floor to floor 01 of SS"), step("through", "Go through HNSC to SS, where this is floor 02"), step("leave", "Leave SS on the west side")], "X", names, "02"),
    ["Enter Mathematical Sciences by the north door", "Stairs down to floor 1 of Social Sciences", "Through Hunter Student Commons to Social Sciences, now floor 2", "Go out by the west door"]);
  assert.deepEqual(says([step("enter", "Enter MS by the main entrance on the north side")], "MS", names), ["Use the main entrance"]);
});

test("a room on the floor one comes in on says so", () => {
  assert.deepEqual(says([step("enter", "Enter MS"), step("arrive", "Arrive at MS 101")], "MS", names, "01"), ["Go in", "Stay on floor 1"]);
  assert.equal(floorSay("B1"), "Floor B1 (basement)");
  assert.equal(floorSay("M"), "Floor M");
});

test("the place's name goes beside its mark, never over a line or off the page", () => {
  assert.deepEqual(nameSpot([850, 650], 200, 40, []), [712, 650]);
  assert.deepEqual(nameSpot([850, 650], 200, 40, [[700, 650]]), [988, 650]);
  assert.equal(nameSpot([850, 650], WIDE, 40, []), null);
});

test("marks where ways start stay off the place and each other", () => {
  const to: P = [800, 600], got = apart([[300, 600], [805, 610], [806, 612]], to), all = [to, ...got];
  assert.deepEqual(got[0], [300, 600]);
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 70)));
});
