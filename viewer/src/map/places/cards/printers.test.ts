import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { exactSpot } from "../poi.ts";
import { placeRef, whatWhere, type Places } from "../places.ts";
import { chipText } from "../shown.ts";
import { sidePrice, spotSay, type Printers } from "./printers.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../../data/${f}`, import.meta.url), "utf8"));

test("a price is said in cents a side", () => assert.equal(sidePrice({ blackWhite: 0.08, colour: 0.2 }), "8¢ a side, 20¢ in colour"));

test("a card says where in the building it is, or that it is not known, and nothing where the room says it", () => {
  const spot = { id: "x", name: "X", title: "Printer (X)", b: "DC", floorId: "DC/FB1", room: null };
  assert.equal(spotSay({ ...spot, near: "Lobby" }), "Lobby");
  assert.equal(spotSay(spot), "Somewhere on this floor");
  assert.equal(spotSay({ ...spot, floorId: null }), "Not listed");
  assert.equal(spotSay({ ...spot, guess: "why" }), "Likely on this floor");
  assert.equal(spotSay({ ...spot, room: "254" }), undefined);
});

test("every printer of data/printers.json is a place, and goes by where it is", () => {
  const { spots } = read("printers.json") as Printers, places = new Map((read("places.json") as Places).places.map((p) => [p.id, p]));
  assert.ok(spots.length >= 9);
  for (const s of spots.filter((x) => !x.why)) {
    const p = placeRef(places.get(s.id)!);
    assert.equal(p.kind, "printer");
    assert.equal(exactSpot(p), !!s.room, `${s.name}: only who is in its room can say they stand at it`);
    assert.equal(p.floorId, s.floorId ?? undefined, s.name);
    assert.deepEqual(chipText(p), [whatWhere(p)![1]], s.name);
  }
});
