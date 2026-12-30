import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { placesBy, seatsBy } from "./counts.ts";
import { facultiesOf } from "./faculty.ts";
import { hourSay } from "../../map/places/parking/parking.ts";
import { colorOf, DATUM_M, legend, lotColor, MAP_MODES, twoColumns, yearBuilt, type Facts, type MapMode } from "./mapModes.ts";

const data = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8"));
const facts = (f: Partial<Facts>): Facts => ({ state: () => "unknown", dates: () => undefined, name: () => undefined, heightM: () => undefined, inside: () => undefined, count: () => undefined, ...f });
/** The legend's words for a building's colour. */
const says = (m: MapMode, f: Partial<Facts>, b = "X") => legend(m).find((r) => r.color === colorOf(m, b, facts(f)))?.label;

test("the year built is the first completion, not a renewal, a demolished part or another block's", () => {
  const b: Record<string, { completion?: { dates: string[] } }> = data("building_info.json").buildings;
  const dates = (code: string) => b[code]?.completion?.dates;
  const names: Record<string, string> = Object.fromEntries(data("campus.json").buildings.map((x: { id: string; names: string[] }) => [x.id, x.names[0]]));
  const want = { MT: 1972, HNSC: 2022, AD: 1960, GS: 1984, ENA: 1968, ENF: 1982, CHC: 1965, CHF: 1966, CHG: 1966, AB: 1987, KNA: 1961, KNB: 1961,
    EDC: 1967, EDT: 1968, TFDL: 2011, EEEL: 2011, DTC: null, TRB: null }; // EDC and EDT share a page that dates the classroom block and the tower
  for (const [code, y] of Object.entries(want)) assert.equal(yearBuilt(code, dates(code), names[code]), y, code);
  assert.equal(yearBuilt("ENG", dates("ENG")), null); // the page dates blocks A to F only
  assert.equal(yearBuilt("RU"), null);
});

test("the legend says what each colour means, the unknown included", () => {
  assert.equal(says("open", { state: () => "open" }), "Open");
  assert.equal(says("open", { state: () => "closed" }), "Closed");
  assert.equal(says("open", {}), "Not known");
  assert.equal(says("year", { dates: () => ["June 1970"] }), "1970s");
  assert.equal(says("year", { dates: () => ["June 2010"] }), "Since 2010");
  assert.equal(says("year", {}), "Not known");
  assert.equal(says("height", { heightM: () => 9.9 }), "Under 10 m");
  assert.equal(says("height", { heightM: () => 45 }), "45 m or more");
  for (const m of Object.keys(MAP_MODES) as MapMode[]) assert.equal(new Set(legend(m).map((r) => r.color)).size, legend(m).length, m);
});

test("a phone's legend is in two columns only where both fit", () => {
  assert.deepEqual((["open", "busy", "ground", "parking", "seats", "faculty"] as const).map((m) => twoColumns(legend(m))), [true, true, true, false, false, false]);
});

test("a building's faculty is that of the offices listed in it; several are said as several", () => {
  const b: Record<string, { inside?: string[] }> = data("building_info.json").buildings;
  const inside = (code: string) => b[code]?.inside;
  const want = { SS: "Arts", AD: "Arts", CHC: "Arts", BI: "Science", SA: "Science", ENB: "Engineering", CCIT: "Engineering", EDC: "Education", SH: "Business",
    MFH: "Law", KNA: "Kinesiology", MT: "Social Work", VSRS: "Veterinary Medicine", ICT: "Several", ES: "Several", PF: "Several", MSC: "None listed", TFDL: "None listed" };
  for (const [code, w] of Object.entries(want)) assert.equal(says("faculty", { inside }, code), w, code);
  for (const code of Object.keys(b)) {
    const all = facultiesOf(inside(code));
    if (all.length === 1) assert.equal(says("faculty", { inside }, code), all[0], `${code}: ${all[0]} has no colour in the legend`);
  }
});

test("counts go by building: the kinds asked for, and teaching rooms' seats only", () => {
  const p = (b: string | null, kind: string) => ({ b, kind }) as Parameters<typeof placesBy>[0][number];
  assert.deepEqual(placesBy([p("MSC", "food"), p("MSC", "cafe"), p("MH", "study"), p(null, "food")], ["food", "cafe"]), { MSC: 2 });
  assert.deepEqual(seatsBy({ "ST 140": { type: "LCTR", cap: 400 }, "ST 141": { classroom: { roomType: "Classroom", capacity: 30 } }, "ST 1": { type: "LAB", cap: 20 }, "MH 2": { type: "CLAS" } }), { ST: 430 });
  const n = (m: "study" | "food" | "seats", v: number) => says(m, { count: () => v });
  assert.deepEqual([n("study", 4), n("study", 5), n("study", 20), n("study", 0)], ["1 to 4", "5 to 9", "20 or more", "None listed"]);
  assert.deepEqual([n("food", 1), n("food", 2), n("food", 10)], ["1", "2 to 9", "10 or more"]);
  assert.deepEqual([n("seats", 99), n("seats", 2000)], ["1 to 99", "2,000 or more"]);
});

test("a car park is as public as its most open stalls", () => {
  const lot = (...p: ("always" | "later" | "no")[]) => legend("parking").find((r) => r.color === lotColor(p.map((x) => ({ public: x }))))?.label;
  assert.deepEqual([lot("no", "always"), lot("no", "later"), lot("no"), lot()], ["Public any time", "After 3:30 p.m., weekends", "Permit only", "Not listed"]);
  assert.equal(hourSay(data("parking.json").publicAfter), "3:30 p.m."); // the legend's words until the file is in
});

test("buildings joined indoors share a colour, another group has its own, and one that stands alone keeps its look", () => {
  const c = (b: string, joined: string[][] | null = [["A", "B"], ["C", "D"]]) => colorOf("indoors", b, facts({ joined }));
  assert.ok(c("A") && c("C"));
  assert.deepEqual([c("A") === c("B"), c("C") === c("D"), c("A") === c("C")], [true, true, false]);
  assert.deepEqual([c("E"), c("A", []), c("A", null)], [null, null, null]);
});

test("the elevation legend's datum is the terrain's", () => assert.equal(DATUM_M, data("terrain.json").datumM));
