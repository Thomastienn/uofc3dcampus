import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { Floor, ItemProp, Prop } from "../../../schema/floorplan";
import { inside } from "../geometry.ts";
import type { Place, Places } from "../map/places.ts";
import { brandColour, FOOD_SIZE } from "./foodProps.ts";
import { placeProps } from "./placeProps.ts";

const x = { origin: [0, 0], mpp: 1, rotation: 0 } as never;
const square = (w: number, d: number): [number, number][] => [[0, 0], [w, 0], [w, d], [0, d]];
/** The items placed for one place in a w x d room. */
function fit(name: string, kind: Place["kind"], w = 6, d = 6): ItemProp[] {
  const floor = { id: "X/F01", spaces: [{ id: "s", kind: "room", polygon: square(w, d), centroid: [0, 0] }] } as unknown as Floor;
  const place: Place = { name, kind, b: "X", floorId: "X/F01", room: null, x: w / 2, z: d / 2, precision: "point" };
  return placeProps(floor, x, null, [place]).filter((p: Prop): p is ItemProp => p.kind === "item");
}
const gear = (items: ItemProp[]) => [...new Set(items.map((p) => p.model).filter((m) => m in FOOD_SIZE))].sort().join(" ");

test("outlet types differ in gear or colour", () => {
  const outlets: [string, Place["kind"]][] = [
    ["Carl's Jr.", "food"], ["A&W", "food"], ["Tim Hortons", "cafe"], ["Starbucks", "cafe"], ["Subway", "food"],
    ["OPA! of Greece", "food"], ["Umi Sushi Express", "food"], ["Jugo Juice", "food"], ["Canadian Pizza Unlimited", "food"],
    ["Dairy Queen / Orange Julius", "food"], ["La Fe Dim Sum", "food"], ["Mr. Pretzels", "food"],
  ];
  const looks = outlets.map(([name, kind]) => `${brandColour(name)} ${gear(fit(name, kind))}`);
  assert.equal(new Set(looks).size, outlets.length, looks.join("\n"));
  assert.match(looks[4], /oven.*sandwich/);
  assert.match(looks[6], /sushi/);
  assert.match(looks[9], /softserve/);
});

test("lounges, shops and bank machines get their own fit-out inside the room", () => {
  const lounge = fit("The Black Lounge", "food", 16, 16);
  for (const m of ["bar", "booth", "vending", "table"]) assert.ok(lounge.some((p) => p.model === m), m);
  for (const p of lounge) assert.ok(inside([p.x, p.z], square(16, 16)), p.model);
  assert.ok(fit("I.D.A. Varsity Drugstore", "shop", 10, 9).some((p) => p.model === "pharmacy"));
  assert.ok(fit("UCalgary Bookstore", "shop", 16, 18).some((p) => p.model === "bookshelf"));
  const atm = fit("TD ATM", "atm").find((p) => p.model === "atm_bank")!;
  assert.equal(atm.c, brandColour("TD ATM"));
});

test("every model has a glb and every tinted kind always carries a tint", () => {
  for (const m of Object.keys(FOOD_SIZE)) assert.ok(existsSync(new URL(`../../../models/_interior/${m}.glb`, import.meta.url)), m);
  const places: Place[] = (JSON.parse(readFileSync(new URL("../../../data/places.json", import.meta.url), "utf8")) as Places).places;
  for (const p of places.filter((p) => p.kind === "food" || p.kind === "cafe" || p.kind === "shop" || p.kind === "atm"))
    for (const item of fit(p.name, p.kind, 12, 12))
      if (["paint", "booth", "vending", "atm_bank"].includes(item.model)) assert.match(item.c ?? "", /^#[0-9a-f]{6}$/, `${p.name} ${item.model}`);
});
