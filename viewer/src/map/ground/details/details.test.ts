// The small details: what each level and season shows, and that those of data/bin/scenery.bin stand where nothing is in their way.
// Run `npm run bake` first.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import type { Point } from "../../../../../schema/floorplan";
import { inside } from "../../../geometry.ts";
import type { Level } from "../../../quality";
import { gridReader } from "../../works/built.ts";
import { lineWidth, MAP_KINDS, project, type OsmGround } from "../osmGround.ts";
import { segDist, type Seg } from "../placing.ts";
import { DETAILS, type DetailKind } from "./kinds.ts";
import { SEEN, SEEN_FURNITURE } from "./seen.ts";
import { baked, isOut, kindsAt, seenFirst } from "./shown.ts";

const ROOT = new URL("../../../../../", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(ROOT + f, "utf8"));
const bin = gunzipSync(readFileSync(ROOT + "data/bin/scenery.bin"));
const { details, detailY, props, works }: { details: Record<string, number[]>; detailY: Record<string, number[]>; props: Record<string, number[]>; works: { built: number[] } } =
  JSON.parse(bin.subarray(4, 4 + bin.readUInt32LE(0)).toString());
const at = (k: string, of = details) => Array.from({ length: (of[k] ?? []).length / 3 }, (_, i) => of[k].slice(3 * i, 3 * i + 2) as Point);
const seen = new Set(SEEN.map((s) => `${s.kind},${s.at.map((v) => Math.round(v * 100) / 100)}`));
/** The guessed ones only: what a photo shows stands where it stands. */
const guessed = (kinds: string[]) => kinds.flatMap((k) => at(k).filter((p) => !seen.has(`${k},${p}`)).map((p) => ({ k, p })));
const WALL = ["ladder", "hose_reel", "wall_light", "hose_connection", "hose_bib", "wall_vent", "downspout", "meter_box", "gas_meter"];
const onGround = Object.keys(details).filter((k) => !WALL.includes(k) && !k.startsWith("roof_"));

test("each level has all the details of the one below and more, Very low none", () => {
  const by = (["verylow", "low", "medium", "high"] as Level[]).map(kindsAt);
  assert.deepEqual(by[0], []);
  for (let i = 1; i < by.length; i++) assert.ok(by[i].length > by[i - 1].length && by[i - 1].every((k) => by[i].includes(k)));
  assert.equal(by[3].length, Object.keys(DETAILS).length);
});

test("blankets, hammocks and balls are out in July and not in January", () => {
  const out = (month: number) => kindsAt("high").filter((k) => isOut(k, new Date(2027, month, 15)));
  for (const k of ["picnic_blanket", "hammock", "ball_soccer"] as DetailKind[]) assert.ok(out(6).includes(k) && !out(0).includes(k));
  assert.ok(out(0).every((k) => !("summer" in DETAILS[k])));
});

test("every kind has a model, and every model of the family a kind", { skip: !existsSync(ROOT + "models/_details/variants.json") && "no models yet" }, () => {
  assert.deepEqual((read("models/_details/variants.json") as { kind: string }[]).map((v) => v.kind).sort(), Object.keys(DETAILS).sort());
});

test("the map has details, each of a known kind and with its height", () => {
  assert.ok(Object.keys(details).length > 20);
  for (const [k, v] of Object.entries(details)) assert.ok(k in DETAILS && v.length === 3 * detailY[k].length && detailY[k].every(Number.isFinite), k);
});

test("no guessed detail is on a road, in a building, a doorway or a closed area", () => {
  const roads = (read("data/osm_ground.json") as OsmGround).lines.filter((l) => l.kind === "road").flatMap((l) => l.line.map(project).slice(1).map((b, i): Seg => [project(l.line[i]), b, lineWidth(l) / 2]));
  const doors = Object.values(read("data/props.json") as Record<string, { kind: string; x: number; z: number }[]>).flat().filter((p) => p.kind === "entrance").map((p): Point => [p.x, p.z]);
  const built = gridReader(works.built), shut = (read("data/amenities.json").closed as { ring: Point[] }[]).map((a) => a.ring);
  const bad = guessed(onGround).flatMap(({ k, p }) => [
    roads.some((s) => segDist(p, s) < s[2]) && "road", k !== "mat_grille" && k !== "coffee_cup" && k !== "books" && !k.startsWith("bike_") && built(...p) && "building",
    k !== "mat_grille" && doors.some((d) => Math.hypot(d[0] - p[0], d[1] - p[1]) < 1.2) && "doorway", shut.some((r) => inside(p, r)) && "closed",
  ].filter(Boolean).map((why) => `${k} ${p} ${why}`));
  assert.deepEqual(bad, []);
  assert.deepEqual(guessed(WALL).filter(({ p }) => doors.some((d) => Math.hypot(d[0] - p[0], d[1] - p[1]) < 0.2)).filter(({ k }) => k !== "wall_light"), []);
});

test("fire equipment stands only where a photo shows it", () => {
  assert.deepEqual(guessed(["hose_connection"]), []);
});

test("furniture seen has its model in models/_props: a kind of the details there would load nothing", () => {
  assert.deepEqual([...new Set(SEEN_FURNITURE.map((f) => f.kind))].filter((k) => !existsSync(`${ROOT}models/_props/${k}.glb`)), []);
});

test("bikes stand at the racks, and what is on a roof is over the ground", () => {
  const racks = at("bike_rack", props);
  for (const { p } of guessed(["bike_upright", "bike_drop"])) assert.ok(racks.some((r) => Math.hypot(r[0] - p[0], r[1] - p[1]) < 2.1), `${p}`);
  for (const k of Object.keys(details).filter((k) => k.startsWith("roof_"))) assert.ok(detailY[k].every((y) => y > 2.5), k);
});

test("a guess gives way to the same thing seen beside it, and a spot's front faces its bearing", () => {
  const vent = { kind: "wall_vent" as const, dir: 90, at: [0, 0] as Point, up: 2 };
  const all = seenFirst([vent], [{ ...vent, at: [1, 0] }, { ...vent, at: [9, 0] }, { ...vent, kind: "hose_bib", at: [1, 0] }]);
  assert.deepEqual(all.map((s) => `${s.kind}${s.at[0]}`), ["wall_vent0", "wall_vent9", "hose_bib1"]);
  const { details: d, detailY: y } = baked([vent], () => MAP_KINDS.grass.y, () => undefined);
  assert.ok(Math.sin(d.wall_vent[2]) > 0.99); // the front, local +z, to the east
  assert.deepEqual(y.wall_vent, [1.75]);
});
