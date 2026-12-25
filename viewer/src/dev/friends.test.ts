import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavGraph, NavNode } from "../../../schema/floorplan";
import { navigator } from "../route/nav.ts";
import { walker } from "./friends.ts";

test("a friend walks the way to the place at walking pace, and their phone is a little off", () => {
  const node = (k: number): NavNode => ({ id: `c${k}`, floorId: "outdoor", point: [k * 50, 0], kind: "corridor" });
  const nav: NavGraph = { nodes: [0, 1, 2].map(node), edges: [0, 1].map((k) => ({ from: `c${k}`, to: `c${k + 1}`, kind: "walk", meters: 50, accessible: true })) };
  const w = walker(navigator(nav), { id: "c0", floorId: "outdoor", x: 0, z: 0 });
  w.go("Tim Hortons @100,0");
  for (let s = 0; s < 40; s++) w.step(1);
  assert.ok(Math.abs(w.here().x - 54) < 0.01 && !w.there);
  let off = 0;
  for (let s = 0; s < 400; s++) w.step(1), (off = Math.max(off, Math.hypot(w.seen().x - w.here().x, w.seen().z)));
  assert.ok(w.there && w.here().x === 100 && off > 1 && off < 40);
});
