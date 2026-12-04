import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { Floor, ItemProp, Prop } from "../../../schema/floorplan";
import { inside } from "../geometry.ts";
import type { Place, Places } from "../map/places/places.ts";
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
const COMMON = ["counter", "register", "fascia", "paint", "table"];
const gear = (items: ItemProp[]) => [...new Set(items.map((p) => p.model).filter((m) => !COMMON.includes(m)))].sort().join(" ");

test("outlets show only the gear their business certainly has", () => {
  const expected: [string, Place["kind"], string][] = [
    ["Carl's Jr.", "food", "drinks kitchen"], ["Tim Hortons", "cafe", "bakes coffee urns"], ["Starbucks", "cafe", "coffee pastry"],
    ["Subway", "food", "drinks sandwich"], ["Dairy Queen / Orange Julius", "food", "juice softserve"], ["Umi Sushi Express", "food", "sushi"],
    ["Jugo Juice", "food", "juice"], ["Canadian Pizza Unlimited", "food", "oven"], ["OPA! of Greece", "food", "gyro"],
    ["Freshco Poke", "food", ""], ["Coffee Company", "cafe", "coffee"], ["Korean BBQ House", "food", "steam"],
    ["Bake Chef Co.", "food", "bake_rack"], ["Just Chicken", "food", "drinks kitchen"], ["Cinnzeo", "food", "coffee pastry"],
  ];
  for (const [name, kind, want] of expected) assert.equal(gear(fit(name, kind)), want, name);
});

test("The Landing: two buffet stations by the wall nearest its point, no kitchen or name board, tables clear of them", () => {
  const out = fit("The Landing", "food", 20, 20), m = (k: string) => out.filter((p) => p.model === k);
  assert.equal(gear(out), "sandwich");
  assert.equal(m("counter").length, 2);
  assert.equal(m("fascia").length, 0);
  for (const p of out) assert.ok(inside([p.x, p.z], square(20, 20)), p.model);
  for (const t of m("table")) for (const c of m("counter")) assert.ok(Math.hypot(t.x - c.x, t.z - c.z) > 3);
});

test("lounges, shops and bank machines get their own fit-out inside the room", () => {
  const lounge = fit("The Black Lounge", "food", 16, 16);
  assert.equal(gear(lounge), "bar");
  assert.ok(lounge.some((p) => p.model === "table"));
  for (const p of lounge) assert.ok(inside([p.x, p.z], square(16, 16)), p.model);
  assert.ok(!fit("Waves Coffee", "cafe", 12, 12).some((p) => p.model === "table"));
  assert.ok(!lounge.some((p) => p.model === "bar_stool"));
  const ldl = fit("Last Defence Lounge (LDL)", "food", 16, 16).filter((p) => p.model === "bar_stool");
  assert.ok(ldl.length >= 8 && ldl.length <= 10, `${ldl.length} stools`);
  assert.equal(fit("Bake Chef Co.", "food").filter((p) => p.model === "bake_rack").length, 2);
  assert.equal(fit("RBC On Campus", "atm", 4, 4).filter((p) => p.model === "high_table").length, 2);
  const quick = fit("Quick Eats", "food", 6, 6);
  assert.equal(gear(quick), "coffee fridge shelf");
  assert.ok(!quick.some((p) => p.model === "counter" || p.model === "register"));
  assert.ok(fit("I.D.A. Varsity Drugstore", "shop", 10, 9).some((p) => p.model === "pharmacy"));
  assert.ok(!fit("Dopamine Dreams", "shop", 12, 12).some((p) => p.model === "shelf"));
  assert.equal(fit("Bound & Copied", "shop", 10, 9).filter((p) => p.model === "copier").length, 2);
  assert.ok(fit("Doucette Library", "service", 12, 12).some((p) => p.model === "bookshelf"));
  assert.ok(!fit("Taylor Family Digital Library", "service", 12, 12).some((p) => p.model === "bookshelf"));
  const td = fit("TD ATM", "atm");
  assert.ok(td.some((p) => p.model === "atm_bank"));
  assert.deepEqual(td.filter((p) => p.model === "paint").map((p) => p.c), [brandColour("TD ATM")]); // topper only, grey sides
  assert.equal(fit("CIBC ATM", "atm").filter((p) => p.model === "paint").length, 3);
});

test("every model has a glb and every tinted kind always carries a tint", () => {
  for (const m of Object.keys(FOOD_SIZE)) assert.ok(existsSync(new URL(`../../../models/_interior/${m}.glb`, import.meta.url)), m);
  const places: Place[] = (JSON.parse(readFileSync(new URL("../../../data/places.json", import.meta.url), "utf8")) as Places).places;
  for (const p of places.filter((p) => p.kind === "food" || p.kind === "cafe" || p.kind === "shop" || p.kind === "atm"))
    for (const item of fit(p.name, p.kind, 12, 12))
      if (item.model === "paint") assert.match(item.c ?? "", /^#[0-9a-f]{6}$/, `${p.name} ${item.model}`);
});
