import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { keepPlace } from "./scroller.ts";

type El = { tag: string; textContent: string; isConnected: boolean; tabIndex?: number; closest: () => El; focus: () => void };
const el = (tag: string, textContent = ""): El => { const e: El = { tag, textContent, isConnected: true, closest: () => e, focus: () => void (page.activeElement = e) }; return e; };
const body = el("body"), page = { body, activeElement: body }, real = { document: globalThis.document, requestAnimationFrame: globalThis.requestAnimationFrame };
afterEach(() => void Object.assign(globalThis, real));

/** What has the focus once `on` is pressed in a card of `was` and the card is then one of `now`. */
function after(was: El[], on: El, now: El[], focused = on): El {
  let has = was, frame = () => {};
  Object.assign(globalThis, { document: page, requestAnimationFrame: (f: () => void) => void (frame = f) });
  page.activeElement = focused;
  keepPlace({ target: on, currentTarget: { querySelectorAll: (what: string) => has.filter((e) => what.split(", ").includes(e.tag)) } } as never);
  has = now;
  for (const e of was) e.isConnected = now.includes(e);
  if (!page.activeElement.isConnected) page.activeElement = body; // as a browser does
  frame();
  return page.activeElement;
}

test("a press that takes its own button away gives the focus to the first new row, the new title, or what stands there now", () => {
  const title = el("h2", "Dates"), row = el("li"), more = el("button"), next = el("li"), link = el("a"), award = el("h2", "An award");
  assert.equal(after([title, row, more, link], more, [title, row, next, link]), next);
  assert.equal(next.tabIndex, -1, "a row that is no button can take it too");
  assert.equal(after([title, row, more], more, [award, el("li")]), award);
  assert.equal(after([title, more, link], more, [title, link]), link);
});
test("the focus stays where it was while the button is there, and where the press gave it none, as in Safari", () => {
  const title = el("h2", "Rooms"), open = el("button"), row = el("li");
  assert.equal(after([title, open], open, [title, open, row]), open);
  assert.equal(after([title, open], open, [title, row], body), body);
});
