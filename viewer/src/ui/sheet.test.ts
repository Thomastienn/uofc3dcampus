import assert from "node:assert/strict";
import { test } from "node:test";
import { raises } from "./sheet.ts";

test("at its opening height or folded, a tap on the handle or a scroll raises the sheet", () => {
  for (const on of ["tap", "scroll"] as const) for (const above of [0, 0.4, -120]) for (const low of [true, false]) assert.ok(raises(on, above, low));
});

test("at full height a tap or a scroll leaves it there", () => {
  assert.ok(!raises("tap", 350, false));
  assert.ok(!raises("scroll", 350, false));
});

test("letting go of the handle raises only a sheet not raised yet, pulled clearly up", () => {
  assert.ok(raises("release", 60, true));
  assert.ok(!raises("release", 3, true), "a tap that wobbled");
  assert.ok(!raises("release", -80, true), "dragged down to fold or close");
  assert.ok(!raises("release", 60, false), "its own stops settle it");
});
