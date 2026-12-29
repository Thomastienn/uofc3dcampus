import assert from "node:assert/strict";
import { test } from "node:test";
import type { Actions } from "./actions.ts";
import { backCloses, layerStep, type Page } from "./back.ts";
import { bind, gpsOff, leaveWalk, openWalk, ui, walking, type UIState } from "./store.ts";

/** A browser tab with this app in it: like a real one, go() lands later (land()). */
function tab(at0?: number) {
  const entries: any[] = ["elsewhere"]; // the state of each
  for (let i = 0; i <= (at0 ?? 0); i++) entries.push(at0 === undefined ? null : { layers: i });
  let at = entries.length - 1;
  const jumps: number[] = [];
  let popped = () => {};
  const push = (state: any) => (entries.splice(++at), entries.push(state));
  function go(n: number) {
    at += n;
    if (at >= 1) popped(); // else: left the app
  }
  const page: Page = {
    history: {
      get state() { return entries[at]; },
      pushState: (s) => void push(s),
      replaceState: (s) => void (entries[at] = s),
      go: (n = 0) => void jumps.push(n),
    },
    addEventListener: (_, f) => void (popped = f),
  };
  const land = () => { while (jumps.length) go(jumps.shift()!); };
  return {
    page, land,
    /** The user's Back or Forward. */
    press: (n = -1) => (go(n), land()),
    /** A new #cam from outside the app, as a test run sets it. */
    hash: () => (push(null), popped()),
    get left() { return at < 1; },
    get depth() { return at - 1; },
  };
}

/** The app over it: named layers, the top one first. */
function app(t: ReturnType<typeof tab>) {
  const back = backCloses(t.page);
  let open: string[] = [];
  const set = (...names: string[]) => {
    open = names;
    back.show(open.map((n) => () => set(...open.filter((o) => o !== n))));
  };
  set();
  return { set, get open() { return open.join(); } };
}

test("each Back closes the top layer, then the next leaves", () => {
  const t = tab(), a = app(t);
  a.set("room", "building"); // a room opens its building under it
  a.set("directions", "room", "building");
  for (const left of ["room,building", "building", ""]) {
    t.press();
    assert.equal(a.open, left);
  }
  assert.equal(t.left, false);
  t.press();
  assert.equal(t.left, true);
});

test("closing by an X leaves no dead Back", () => {
  const t = tab(), a = app(t);
  a.set("route", "room", "building");
  a.set("building"); // two at once
  t.land();
  assert.equal(t.depth, 1);
  a.set();
  t.land();
  assert.equal(t.depth, 0);
  t.press();
  assert.equal(t.left, true);
});

/** A route with its walk as the store holds them; null: the route is being found again. `going`: "Show me the way" was pressed. */
const onRoute = (walk: object | null, going = false) => ({
  route: { busy: !walk }, walk: walk && { playing: false, s: 0, view: "map", live: false, ...walk }, going,
}) as unknown as Pick<UIState, "route" | "walk" | "going">;

test("the walk is a layer over the route: Back leaves it first, clearing the route closes both", () => {
  const t = tab(), back = backCloses(t.page);
  let s = onRoute({});
  const set = (now: typeof s) => {
    s = now;
    const layers: [unknown, () => void][] = [[walking(s), () => set(onRoute({}))], [s.route, clear]];
    back.show(layers.filter(([open]) => open).map(([, close]) => close));
  };
  const clear = () => set({ ...s, route: null, walk: null });
  const play = () => set(onRoute({ playing: true, s: 9, view: "walk" }, true));
  set(s);
  assert.equal(t.depth, 1);
  play();
  assert.equal(t.depth, 2);
  t.press();
  assert.deepEqual([t.depth, !!s.route, walking(s)], [1, true, false]);
  play();
  clear();
  t.land();
  assert.equal(t.depth, 0);
  t.press();
  assert.equal(t.left, true);
});

test("the walk shows once opened, or a preview moved or seen in another view; GPS alone leaves the plan", () => {
  const open = (walk: object | null, going = false) => walking(onRoute(walk, going));
  assert.equal(open({}), false);
  assert.equal(open({}, true), true);
  assert.equal(open({ s: 5 }), true);
  assert.equal(open({ view: "follow" }), true);
  assert.deepEqual([open({ live: true, s: 5 }), open({ live: true, s: 5 }, true)], [false, true]);
  assert.equal(open({ live: true, playing: true }), true); // played over the GPS walk
  assert.deepEqual([open(null), open(null, true)], [false, true]); // found again
  assert.equal(walking({ route: null, walk: null, going: true }), false);
});

test("the walk opens close on the walker in 2D; left, it is at its start on the map, but GPS keeps a walker, and a preview over them only stops", () => {
  const did: unknown[] = [];
  const note = (name: string) => (v: unknown) => void did.push([name, v]);
  bind({ setPlaying: note("playing"), setView: note("view"), scrub: note("scrub") } as unknown as Actions);
  ui.set({ ...onRoute({}), topDown: true });
  openWalk();
  assert.deepEqual([did.splice(0), ui.get().going], [[["view", "follow"]], true]);
  openWalk(); // open already: the view stays as picked
  assert.deepEqual(did, []);
  ui.set(onRoute({ playing: true, s: 9, view: "follow" }, true));
  leaveWalk();
  assert.deepEqual([did.splice(0), ui.get().going], [[["playing", false], ["view", "map"], ["scrub", 0]], false]);
  ui.set(onRoute({ playing: true, s: 9, view: "follow", live: true }, true));
  leaveWalk();
  assert.deepEqual([did.splice(0), ui.get().going], [[["playing", false]], true]);
  ui.set(onRoute({ s: 9, view: "follow", live: true }, true));
  leaveWalk();
  assert.deepEqual([did, ui.get().going], [[["playing", false], ["view", "map"]], false]);
});

test("location off: the plan stays, its walk back at the start; a walk goes on as a preview from there", () => {
  bind({ scrub: (s: number) => ui.set({ walk: { ...ui.get().walk!, s } }) } as unknown as Actions);
  const off = (going: boolean) => (ui.set(onRoute({ live: true, s: 9 }, going)), gpsOff(), [walking(ui.get()), ui.get().walk!.live, ui.get().walk!.s]);
  assert.deepEqual(off(false), [false, false, 0]);
  assert.deepEqual(off(true), [true, false, 9]);
});

test("what opens while the history still steps back counts", () => {
  const t = tab(), a = app(t);
  a.set("room");
  a.set();
  a.set("directions", "lot");
  t.land();
  assert.equal(a.open, "directions,lot");
  assert.equal(t.depth, 2);
  t.press();
  assert.equal(a.open, "lot");
});

test("Forward opens nothing and leaves no dead Back", () => {
  const t = tab(), a = app(t);
  a.set("room");
  t.press();
  t.press(1);
  assert.equal(a.open, "");
  assert.equal(t.depth, 0);
});

test("a jump over several entries closes one layer, and the rest keep their Back", () => {
  const t = tab(), a = app(t);
  a.set("directions", "room", "building");
  t.press(-3);
  assert.equal(a.open, "room,building");
  assert.equal(t.depth, 2);
});

test("a reload with cards open starts from the plain map's entry", () => {
  const t = tab(2), a = app(t);
  t.land();
  assert.equal(t.depth, 0);
  a.set("room");
  t.press();
  assert.equal(a.open, "");
  assert.equal(t.left, false);
});

test("a new #cam from outside closes nothing, and its Back is a step between views, not layers", () => {
  const t = tab(), a = app(t);
  a.set("room");
  t.hash();
  assert.deepEqual([a.open, layerStep()], ["room", false]);
  t.press();
  assert.deepEqual([a.open, layerStep()], ["room", false]);
  t.press();
  assert.deepEqual([a.open, layerStep()], ["", true]);
});
