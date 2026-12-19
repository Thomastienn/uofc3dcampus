import assert from "node:assert/strict";
import { test } from "node:test";
import { backCloses, type Page } from "./back.ts";

/** A browser tab with this app in it: like a real one, go() lands later (land()), and a new hash is an entry of its own. */
function tab(at0?: number) {
  const entries: { state: any; url: string }[] = [{ state: null, url: "elsewhere" }];
  for (let i = 0; i <= (at0 ?? 0); i++) entries.push({ state: at0 === undefined ? null : { layers: i }, url: "/" });
  let at = entries.length - 1;
  const jumps: number[] = [], on: Record<string, ((e: any) => void)[]> = { popstate: [], hashchange: [] };
  const fire = (type: string, e = {}) => {
    let stopped = false;
    for (const f of on[type]) if (!stopped) f({ ...e, stopImmediatePropagation: () => (stopped = true) });
  };
  const push = (state: any, url = entries[at].url) => (entries.splice(++at), entries.push({ state, url }));
  function go(n: number) {
    const oldURL = entries[at].url;
    at += n;
    if (at < 1) return; // left the app
    fire("popstate");
    if (entries[at].url !== oldURL) fire("hashchange", { oldURL });
  }
  const page: Page = {
    history: {
      get state() { return entries[at].state; },
      pushState: (s) => void push(s),
      replaceState: (s, _, url) => void (entries[at] = { state: s, url: String(url ?? entries[at].url) }),
      go: (n = 0) => void jumps.push(n),
    },
    addEventListener: (type, f, capture) => void (capture ? on[type].unshift(f) : on[type].push(f)),
  };
  const land = () => { while (jumps.length) go(jumps.shift()!); };
  return {
    page, land,
    /** The user's Back or Forward. */
    press: (n = -1) => (go(n), land()),
    /** A new #cam from outside the app, as a test run sets it. */
    hash: (url: string) => { const oldURL = entries[at].url; push(null, url); fire("popstate"); fire("hashchange", { oldURL }); },
    rewrite: (url: string) => void (entries[at].url = url),
    onHash: (f: () => void) => void on.hashchange.push(f),
    get left() { return at < 1; },
    get depth() { return at - 1; },
    get url() { return entries[at].url; },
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

test("Back keeps the #cam on screen; a #cam from outside still moves the camera and closes nothing", () => {
  const t = tab(), a = app(t);
  let moved = 0;
  t.onHash(() => moved++);
  t.rewrite("/#cam=1");
  a.set("room");
  t.rewrite("/#cam=2"); // ?dev: the camera moved
  t.press();
  assert.deepEqual([a.open, t.url, moved], ["", "/#cam=2", 0]);
  a.set("room");
  t.hash("/#cam=3");
  assert.deepEqual([a.open, moved], ["room", 1]);
  t.press(); // back to the view before
  assert.deepEqual([a.open, t.url, moved], ["room", "/#cam=2", 2]);
  t.press();
  assert.equal(a.open, "");
});
