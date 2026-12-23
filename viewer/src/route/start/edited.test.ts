import assert from "node:assert/strict";
import { test } from "node:test";
import type { RoomRef } from "../../ui/store.ts";
import { edited } from "./edited.ts";

const room = (room: string): RoomRef => ({ b: "MS", bName: "Mathematical Sciences", f: "MS-02", level: "02", room });
const [a, b, c, d] = ["201", "211", "217", "220"].map(room), route = { from: a, stops: [b, c] };

test("another start keeps the stops, in their order", () => {
  assert.deepEqual(edited("start", route, d, { from: d, stops: [b] }), { from: d, stops: [b, c] });
});

test("one more stop goes last, from the same start; one already on the route changes nothing", () => {
  assert.deepEqual(edited("stop", route, d, { from: c, stops: [d] }), { from: a, stops: [b, c, d] });
  assert.equal(edited("stop", route, b, { from: c, stops: [b] }), null);
});
