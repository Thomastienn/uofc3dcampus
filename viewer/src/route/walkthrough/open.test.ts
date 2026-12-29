import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import type { NavNode } from "../../../../schema/floorplan.ts";
import type { Mode } from "../../camera/camera.ts";
import { campusScene, type Built } from "../../campus/scene.ts";
import { ui } from "../../ui/store.ts";
import { routeFloors, routeOpen } from "./open.ts";

const way = ["SB/F01", "SB/F01", "SB/F02", "outdoor", "MS/B1", "MS/F01", "MS/F01"];

test("each building of a route shows the floor the walker comes to next, and the last one walked once behind them", () => {
  const at = (i: number) => Object.fromEntries(routeFloors(way, i, (f) => (f === "outdoor" ? undefined : f.split("/")[0])));
  assert.deepEqual(at(0), { SB: "SB/F01", MS: "MS/B1" });
  assert.deepEqual(at(2), { SB: "SB/F02", MS: "MS/B1" }); // up the stairs: the floor goes with them
  assert.deepEqual(at(3), { SB: "SB/F02", MS: "MS/B1" });
  assert.deepEqual(at(6), { SB: "SB/F02", MS: "MS/F01" });
});

/** A campus of SB, MS and AB, its picks made as campus/selection/select.ts makes them. */
function setup() {
  const campus = campusScene(() => 0), view = { mode: "map" as Mode };
  for (const [id, levels] of [["SB", ["F01", "F02"]], ["MS", ["B1", "F01"]], ["AB", ["F01", "F02"]]] as const)
    campus.add({ id, base: 0, floors: levels.map((l, order) => ({ id: `${id}/${l}`, level: l, order, y: order * 4, group: new THREE.Group(), rooms: [] })) } as unknown as Built);
  const showFloor = (f: string | null) => ui.set({ floor: campus.showFloor(f, open.also())?.id ?? null });
  const select = (id: string | null) => (campus.select(id), showFloor(null));
  const open = routeOpen(campus, { mode: () => view.mode, near: () => [], select, showFloor, showExteriors() {} });
  /** The building picked, and the floors buildings are cut down to. */
  const seen = () => [campus.current?.id ?? null, [...campus.shown].sort()];
  const go = (mode: Mode, i: number) => ((view.mode = mode), open.update() && open.place(i));
  ui.set({ topDown: true, floor: null });
  open.walk(way.map((floorId) => ({ floorId })) as NavNode[]);
  open.place(0);
  return { open, select, showFloor, seen, go };
}

test("on the 2D map a route's buildings open, follow the walker, and close with the route", () => {
  const { open, seen } = setup();
  assert.deepEqual(seen(), ["SB", ["MS/B1", "SB/F01"]]);
  open.place(2);
  assert.deepEqual(seen(), ["SB", ["MS/B1", "SB/F02"]]);
  open.place(3);
  assert.deepEqual(seen(), [null, ["MS/B1", "SB/F02"]]); // outside: none picked, all still open
  open.place(6);
  assert.deepEqual(seen(), ["MS", ["MS/F01", "SB/F02"]]);
  open.walk(null);
  assert.deepEqual(seen(), [null, []]);
});

test("they close on the 3D map, at eye level and under the drone, and open again after", () => {
  const { open, seen, go } = setup();
  for (const mode of ["walk", "drone"] as const) {
    go(mode, 0);
    assert.deepEqual(seen(), [null, []], mode);
    open.place(4); // the walk goes on meanwhile
    assert.deepEqual(seen(), [null, []], mode);
    go("map", 0);
    assert.deepEqual(seen(), ["SB", ["MS/B1", "SB/F01"]], mode);
  }
  ui.set({ topDown: false });
  open.update();
  assert.deepEqual(seen(), [null, []]);
});

test("a building or floor the user picks during the route stays when the route goes", () => {
  const { open, select, showFloor, seen } = setup();
  select("AB");
  showFloor("AB/F02");
  open.walk(null);
  assert.deepEqual(seen(), ["AB", ["AB/F02"]]);
});

test("the floor turned off shows all floors of the walker's building", () => {
  const { showFloor, seen } = setup();
  showFloor(null);
  assert.deepEqual(seen(), ["SB", ["MS/B1"]]);
});
