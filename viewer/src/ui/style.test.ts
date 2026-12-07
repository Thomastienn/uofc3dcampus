import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const CSS = readFileSync(new URL("../style.css", import.meta.url), "utf8");

test("keyboard-hint CSS rule is scoped to anchored hints so non-modal BottomSheet dialogs stay visible", () => {
  // Non-modal Astryx BottomSheet renders as <dialog popover="manual">, while RoutePanel inside it
  // mounts SegmentedControl (which renders <kbd> hints). An unscoped [popover]:has(kbd) hides the sheet.
  assert.doesNotMatch(CSS, /(^|\n)\s*\[popover\]:has\(/);
  assert.match(CSS, /\[popover\]\[data-layer-anchored\]:has\(/);
});
