import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { sheetStop } from "./sheetStop.ts";

// App passes openingHeight to BottomSheet. On an install without patches/ the sheet opens at full height and nothing else fails.
test("the installed Astryx BottomSheet has the openingHeight patch", () => {
  const js = readFileSync(new URL("../../node_modules/@astryxdesign/core/dist/BottomSheet/useSheetGestures.js", import.meta.url), "utf8");
  assert.match(js, /openingHeight/, "run `npm install` in viewer/ where node_modules lives");
});

test("a stop is the same px wherever the sheet is drawn, and still covers a part of a px", () => {
  assert.deepEqual([642, 642.0000305175781, 641.9999694824219].map(sheetStop), [642, 642, 642]);
  assert.equal(sheetStop(642 + 1 / 64), 643);
});
