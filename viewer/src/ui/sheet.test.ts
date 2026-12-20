import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// App passes openingHeight to BottomSheet. On an install without patches/ the sheet opens at full height and nothing else fails.
test("the installed Astryx BottomSheet has the openingHeight patch", () => {
  const js = readFileSync(new URL("../../node_modules/@astryxdesign/core/dist/BottomSheet/useSheetGestures.js", import.meta.url), "utf8");
  assert.match(js, /openingHeight/, "run `npm install` in viewer/ where node_modules lives");
});
