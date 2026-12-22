import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { accent, mix } from "./palette.ts";

const DOORS = new URL("../../../../../data/doors.json", import.meta.url);

test("buildings joined by a link have different accents", { skip: !existsSync(DOORS) && "no data/doors.json" }, () => {
  const doors: { floor: string; to?: string }[] = JSON.parse(readFileSync(DOORS, "utf8"));
  const alike = doors.filter((d) => d.to).map((d) => [d.floor, d.to!].map((id) => id.split("/")[0])).filter(([a, b]) => a !== b && accent(a) === accent(b));
  assert.deepEqual(alike, []);
});

test("white text reads on every accent", () => {
  const light = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const b of ["AB", "AD", "BI", "CHC", "EDC", "MS", "SB", "TFDL"]) assert.ok(1.05 / (light(accent(b)) + 0.05) >= 4.5, b);
});

test("mix blends two colours", () => assert.equal(mix("#000000", "#ff8000", 0.5), "#804000"));
