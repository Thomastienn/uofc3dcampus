import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("a place's row has the hue of its map pin", () => {
  const css = read("../places.css") + read("../../../campus/tags.css"), rows = read("./SpotItem.tsx").match(/HUES[^]*?\n};/)![0];
  const pins = [...css.matchAll(/((?:^\.tag\.\w+[ ,{\n]+)+)\s*--poi: var\(--color-icon-(\w+)\)/gm)].flatMap(([, tags, hue]) => [...tags.matchAll(/\.tag\.(\w+)/g)].map((t) => [t[1], hue]));
  assert.ok(pins.length > 20);
  for (const [kind, hue] of pins) if (kind !== "washroom") assert.match(rows, new RegExp(`\\b${kind}: "${hue}"`), kind);
});
