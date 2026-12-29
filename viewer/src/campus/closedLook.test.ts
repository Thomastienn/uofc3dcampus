import { test } from "node:test";
import assert from "node:assert/strict";
import { closedOn } from "./closedLook.ts";
import type { UIState } from "../ui/store.ts";

const route = (r: Partial<NonNullable<UIState["route"]>>) => r as UIState["route"];
const at = new Date(0);

test("only the route's closed buildings are tinted: gone round, or closed when it gets there", () => {
  const r = route({ shut: ["SS"], warnings: [{ b: "ICT", kind: "closed", at, change: null }, { b: "AD", kind: "closing", at, change: null }] });
  assert.deepEqual([...closedOn(r)], ["SS", "ICT"]);
  assert.equal(closedOn(null).size, 0);
});
