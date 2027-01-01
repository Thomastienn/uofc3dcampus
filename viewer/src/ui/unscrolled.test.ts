import assert from "node:assert/strict";
import { test } from "node:test";
import { keepUnscrolled } from "./unscrolled.ts";

/** A page as iOS leaves it: `field` is what has the focus, `y` how far the keyboard slid the page up. */
function page() {
  const on = new EventTarget(), viewport = Object.assign(new EventTarget(), { scale: 1, offsetTop: 0 });
  const p = Object.assign(on, {
    scrollY: 0, field: null as string | null, visualViewport: viewport,
    document: Object.assign(new EventTarget(), { get activeElement() { return { matches: (s: string) => !!p.field && s.split(", ").includes(p.field) }; } }),
    requestAnimationFrame: (f: () => void) => (f(), 0),
    scrollTo: () => { p.scrollY = viewport.offsetTop = 0; },
  });
  keepUnscrolled(p as unknown as Window);
  return p;
}

test("the page goes back to its top once the keyboard is gone, so a tap hits what is drawn there", () => {
  const p = page();
  p.field = "input", p.scrollY = 300;
  p.dispatchEvent(new Event("scroll"));
  assert.equal(p.scrollY, 300, "typing: iOS keeps the field over the keyboard");
  p.field = null;
  p.document.dispatchEvent(new Event("focusout"));
  assert.equal(p.scrollY, 0);
});

test("a slide that iOS leaves after the field lost the focus is undone too", () => {
  const p = page();
  p.visualViewport.offsetTop = 24;
  p.visualViewport.dispatchEvent(new Event("resize"));
  assert.equal(p.visualViewport.offsetTop, 0);
});

test("a page someone zoomed into stays where they moved it", () => {
  const p = page();
  p.visualViewport.scale = 2, p.visualViewport.offsetTop = 120;
  p.visualViewport.dispatchEvent(new Event("scroll"));
  assert.equal(p.visualViewport.offsetTop, 120);
});
