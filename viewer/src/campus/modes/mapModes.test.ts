import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { colorOf, DATUM_M, legend, MAP_MODES, yearBuilt, type Facts, type MapMode } from "./mapModes.ts";

const data = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8"));
const facts = (f: Partial<Facts>): Facts => ({ state: () => "unknown", dates: () => undefined, heightM: () => undefined, ...f });
/** The legend's words for a building's colour. */
const says = (m: MapMode, f: Partial<Facts>, b = "X") => legend(m).find((r) => r.color === colorOf(m, b, facts(f)))?.label;

test("the year built is the first completion, not a renewal, a demolished part or another block's", () => {
  const b: Record<string, { completion?: { dates: string[] } }> = data("building_info.json").buildings;
  const dates = (code: string) => b[code]?.completion?.dates;
  const want = { MT: 1972, HNSC: 2022, AD: 1960, GS: 1984, ENA: 1968, ENF: 1982, CHC: 1965, CHG: 1966, AB: 1987, KNA: 1961 };
  for (const [code, y] of Object.entries(want)) assert.equal(yearBuilt(code, dates(code)), y, code);
  assert.equal(yearBuilt("ENG", dates("ENG")), null); // the page dates blocks A to F only
  assert.equal(yearBuilt("RU"), null);
});

test("the legend says what each colour means, the unknown included", () => {
  assert.equal(says("open", { state: () => "open" }), "Open");
  assert.equal(says("open", { state: () => "closed" }), "Closed");
  assert.equal(says("open", {}), "Hours not known");
  assert.equal(says("year", { dates: () => ["June 1970"] }), "1970 to 1979");
  assert.equal(says("year", { dates: () => ["June 2010"] }), "2010 and later");
  assert.equal(says("year", {}), "Year not known");
  assert.equal(says("height", { heightM: () => 9.9 }), "Under 10 m");
  assert.equal(says("height", { heightM: () => 45 }), "45 m and over");
  for (const m of Object.keys(MAP_MODES) as MapMode[]) assert.equal(new Set(legend(m).map((r) => r.color)).size, legend(m).length, m);
});

test("the elevation legend's datum is the terrain's", () => assert.equal(DATUM_M, data("terrain.json").datumM));
