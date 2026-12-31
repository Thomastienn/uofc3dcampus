import assert from "node:assert/strict";
import { test } from "node:test";
import type { BuildingModel } from "../../../../schema/model";
import { placeRef, type Place } from "./places.ts";
import { exactSpot, searchable } from "./poi.ts";

const stop = (name: string, ref: string | null, routes: string | null, x = 0) => ({ x, z: 0, turn: 0, name, ref, routes, shelter: false, bench: false });
const model = (code: string, name?: string): BuildingModel =>
  ({ code, name, url: "", centroidLatLon: [51.0754985, -114.1301478], heightM: 1, triangles: 1, bytes: 1, approx: false });

const all = searchable(
  {
    stops: [stop("University of Calgary Bus Terminal", "5408", "9, 20"), stop("Bus stop", null, "9"), stop("Downtown", "5146", null, 4000),
      stop("Brentwood LRT Station", "6846|6751", null)],
    stations: [{ x: 540, z: 0, name: "University station" }],
    lots: [{ x: 0, z: 0, name: "Lot 10" }, { x: 5, z: 0, name: "Energy Resources" }, { x: 9, z: 0, name: "Energy Resources" }],
    trains: [],
  },
  [model("ART_ROCK_E", "The Rock (painted)"), model("ART_ROCK_W", "The Rock (painted)"), model("SPT_FIELD_2", "Field 2"), model("AB", "Administration"), model("ART_X")],
);

test("searchable: stops, stations, lots, art and sports near campus, each once", () => {
  assert.deepEqual(all.map((p) => `${p.kind} ${p.name}`), [
    "stop University of Calgary Bus Terminal", "stop Bus stop", "stop Brentwood LRT Station", "station University station",
    "lot Lot 10", "lot Energy Resources", "art The Rock (painted)", "sport Field 2",
  ]);
  assert.equal(all[0].sub, "Bus stop 5408 · Routes 9, 20");
  assert.equal(all[1].sub, "Bus stop · Routes 9");
  assert.deepEqual(all.filter((p) => p.credit).map((p) => p.kind), ["art", "sport"], "their card credits the map they are placed by");
});

test("I'm here: rooms and exact points, with or without a floor; not areas, nor places known only by their building", () => {
  const place = (precision: Place["precision"], floorId: string | null) =>
    placeRef({ id: "p", name: "P", kind: "food", b: "MSC", floorId, room: null, x: 1, z: 2, precision });
  assert.ok(exactSpot({ b: "MS", bName: "Math Sciences", f: "MS/F02", level: "02", room: "211" }));
  assert.ok(exactSpot(place("point", "MSC/F02")));
  assert.ok(exactSpot(place("point", null)));
  assert.ok(!exactSpot(place("building", "MSC/F02")));
  assert.ok(!exactSpot(place("building", null)));
  assert.ok(!exactSpot({ kind: "here", name: "Your location", sub: "GPS", x: 1, z: 2 }));
  assert.deepEqual([...new Set(all.filter(exactSpot).map((p) => p.kind))], ["stop", "art"]);
});

test("residence models are places; with none there are none", () => {
  const marks = { stops: [], stations: [], lots: [], trains: [] };
  assert.deepEqual(searchable(marks, [model("YA", "Yamnuska Hall"), model("CR"), model("MH", "MacEwan Hall")]).map((p) => [p.kind, p.name, p.sub]),
    [["residence", "Yamnuska Hall", "Residence"]]);
  assert.deepEqual(searchable(marks, []), []);
});
