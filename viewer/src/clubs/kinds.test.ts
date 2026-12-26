import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { kindOf } from "./kinds.ts";
import type { ClubsFile } from "./list.ts";

test("a club goes by the words of its name, and by none where they do not say", () => {
  const want = {
    "University of Calgary Chess Club": "hobbies", "Calgary eSports United": "hobbies", "UC Pottery Studio": "arts", "Table Tennis Club": "sports", "South Asian Students' Association": "culture",
    "South Asian Women's Wellness Society": "health", "Environmental Science Student Association": "studies", "Political Science Association": "studies", "Muslim Innovators in Science & Technology": "faith",
    "Bhakti Yoga Club": "faith", "STEM Fellowship": "studies", "Engineers Without Borders": "causes", "The Palliser Club": undefined, "Shenanigans! Club": undefined,
  };
  for (const [name, kind] of Object.entries(want)) assert.equal(kindOf(name), kind, name);
});

test("most clubs have a kind, so the grid leads to them", () => {
  const { clubs } = JSON.parse(readFileSync(new URL("../../../data/clubs.json", import.meta.url), "utf8")) as ClubsFile;
  assert.ok(clubs.filter((c) => kindOf(c.name)).length > clubs.length * 0.85);
});
