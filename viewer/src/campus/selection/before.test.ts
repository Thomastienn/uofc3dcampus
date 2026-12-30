import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { Vector3 } from "three";
import { ui, type PoiRef, type Spot, type UIState } from "../../ui/store.ts";
import { mapBefore } from "./before.ts";

const spot = (name: string): PoiRef => ({ kind: "food", name, sub: "", x: 0, z: 0 });
const route = (to: Spot) => ({ busy: false, msg: "", from: spot("start"), to, stops: [to], listed: false, loop: false });

/** The map as select.ts, the camera and the pins keep it, with the store. */
function setup() {
  const at = (x: number) => ({ pos: new Vector3(x, 100, 0), target: new Vector3(x, 0, 0) });
  let here = at(0), looked = false;
  const pinned: string[][] = [];
  const cam = { get at() { return here; }, fly: (pos: Vector3, target: Vector3) => void (here = { pos, target }), look: () => void (looked = true) };
  const select = (id: string | null) => ui.set({ building: id ? { id, name: id, floors: [] } : null, floor: null, place: null });
  const pick = (s: Spot, building: string | null = null) => {
    const picked = before.place();
    select(building);
    ui.set({ place: { ...s } as Spot });
    picked();
  };
  const before = mapBefore({ cam, select, showFloor: (floor) => ui.set({ floor, place: null }), pickSpot: (s) => pick(s), pin: (spots) => void pinned.push(spots.map((s) => (s as PoiRef).name)) });
  /** What route.ts leaves of the map once a way is found. */
  const go = (to: Spot) => (before.route(), ui.set({ shown: null, route: route(to) }), select(null), (here = at(500)));
  const close = () => (ui.set({ route: null }), before.routeClosed());
  return { before, pick, go, close, select, pinned, move: (x: number) => void (here = at(x)), get x() { return here.target.x; }, get looked() { return looked; } };
}
const name = () => (ui.get().place as PoiRef | null)?.name;
beforeEach(() => ui.set({ place: null, shown: null, route: null, building: null, floor: null, topDown: false } as Partial<UIState>));

test("closing a route leads back to the spot, its pins and the view before each", () => {
  const m = setup(), shown = { q: "study", spots: [spot("one"), spot("two")] };
  ui.set({ shown });
  m.pick(spot("one"), "TFDL");
  m.move(40);
  const card = ui.get().place;
  m.go(spot("one"));
  m.close();
  assert.deepEqual([ui.get().place, ui.get().shown, m.x, m.pinned], [card, shown, 40, [["one", "two"]]]);
  assert.ok(m.before.closePlace());
  assert.deepEqual([name(), ui.get().shown, ui.get().building, m.x], [undefined, shown, null, 0]);
});

test("a place looked at over a route gives the route's floor and view back, however many were looked at", () => {
  const m = setup();
  m.go(spot("end"));
  m.select("MS");
  ui.set({ floor: "MS/F02" });
  m.pick(spot("one"), "ST"), m.move(1);
  m.pick(spot("two"), "SA"), m.move(2);
  assert.ok(m.before.closePlace());
  assert.deepEqual([name(), ui.get().building?.id, ui.get().floor, m.x], [undefined, "MS", "MS/F02", 500]);
});

test("a second route in place of the first still leads back to what the first opened over", () => {
  const m = setup();
  m.pick(spot("card")), m.move(7);
  m.go(spot("card")), m.go(spot("other")), m.close();
  assert.deepEqual([name(), m.x], ["card", 7]);
});

test("what was opened meanwhile stays, and a place over nothing closes as it does", () => {
  const m = setup();
  m.pick(spot("card"));
  assert.equal(m.before.closePlace(), false);
  m.go(spot("card"));
  m.pick(spot("newer"));
  m.close();
  assert.deepEqual([name(), m.before.closePlace()], ["newer", false]);
});

test("a route whose building the user went on to, or Meet took over from, leads back to nothing", () => {
  const m = setup();
  m.pick(spot("card"));
  m.go(spot("card"));
  m.before.forget(), m.select("MS");
  m.close();
  assert.deepEqual([name(), ui.get().building?.id, m.x], [undefined, "MS", 500]);
});

test("switched to 2D meanwhile, the old spot is looked at from above, not at the old tilt", () => {
  const m = setup();
  m.go(spot("end"));
  ui.set({ topDown: true });
  m.close();
  assert.ok(m.looked);
});
