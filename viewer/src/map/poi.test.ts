import assert from "node:assert/strict";
import { test } from "node:test";
import type { BuildingModel } from "../../../schema/model";
import { findPois, searchable } from "./poi.ts";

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
});

test("findPois matches names without spaces or case, and stop numbers by prefix", () => {
  const names = (q: string) => findPois(all, q).map((p) => p.name);
  assert.deepEqual(names("lot 10"), ["Lot 10"]);
  assert.deepEqual(names("rock"), ["The Rock (painted)"]);
  assert.deepEqual(names("540"), ["University of Calgary Bus Terminal"]);
  assert.deepEqual(names("6751"), ["Brentwood LRT Station"], "second of a merged ref");
  assert.deepEqual(names("9"), [], "route numbers are not stop numbers");
  assert.deepEqual(names(" "), []);
});

test("residence models are places; with none there are none", () => {
  const marks = { stops: [], stations: [], lots: [], trains: [] };
  assert.deepEqual(searchable(marks, [model("YA", "Yamnuska Hall"), model("CR"), model("MH", "MacEwan Hall")]).map((p) => [p.kind, p.name, p.sub]),
    [["residence", "Yamnuska Hall", "Residence"]]);
  assert.deepEqual(searchable(marks, []), []);
});
