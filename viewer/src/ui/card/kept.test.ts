import assert from "node:assert/strict";
import { test } from "node:test";
import { ui, type PoiRef } from "../store.ts";
import { planFold } from "./kept.ts";

const end: PoiRef = { kind: "food", name: "end", sub: "", x: 0, z: 0 }, route = { busy: false, msg: "", from: end, to: end, stops: [end], listed: false, loop: false };

test("a section of the plan stays open until it is closed or the route is", () => {
  const open = () => planFold("alts").defaultIsOpen;
  ui.set({ route });
  planFold("alts").onOpenChange(true);
  ui.set({ route: { ...route, busy: true } });
  assert.deepEqual([open(), planFold("stops").defaultIsOpen], [true, false]);
  planFold("alts").onOpenChange(false);
  assert.equal(open(), false);
  planFold("alts").onOpenChange(true);
  ui.set({ route: null });
  assert.equal(open(), false);
});
