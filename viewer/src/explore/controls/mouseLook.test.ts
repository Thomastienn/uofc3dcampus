import { test } from "node:test";
import assert from "node:assert/strict";
import { frees, mouseLook } from "./mouseLook.ts";

/** A page whose pointer can be taken, as far as mouseLook asks it. */
function page(panel = false) {
  const doc = Object.assign(new EventTarget(), {
    pointerLockElement: null as unknown,
    querySelector: () => (panel ? {} : null),
    exitPointerLock() { set(null); },
  });
  const el = { ownerDocument: doc, async requestPointerLock() { set(el); } };
  function set(to: unknown) { doc.pointerLockElement = to; doc.dispatchEvent(new Event("pointerlockchange")); }
  return { doc, el: el as unknown as HTMLElement, set };
}
const device = (fine: boolean) => { globalThis.matchMedia = () => ({ matches: fine }) as MediaQueryList; };
const move = (x: number, y: number) => Object.assign(new Event("mousemove"), { movementX: x, movementY: y });

test("walking takes the mouse, which then looks round with no button held", () => {
  device(true);
  const { doc, el } = page(), turns: number[] = [], states: boolean[] = [], look = mouseLook(el, (dx) => turns.push(dx), (on) => states.push(on));
  doc.dispatchEvent(move(10, 0));
  assert.deepEqual(turns, []);
  look.take();
  doc.dispatchEvent(move(10, 0));
  doc.dispatchEvent(move(900, 0)); // a browser's false jump
  assert.ok(look.held && turns.length === 1 && turns[0] > 0);
  look.dispose();
  assert.deepEqual(states, [true]); // nobody is told once it is over
  assert.equal(doc.pointerLockElement, null);
});

test("touch and an open panel keep the pointer", () => {
  for (const [fine, panel] of [[false, false], [true, true]]) {
    device(fine);
    const { el } = page(panel), look = mouseLook(el, () => {}, () => {});
    look.take();
    assert.equal(look.held, false);
  }
});

test("the first Esc frees the pointer and the second leaves, whether or not the browser passes the first on", () => {
  device(true);
  const { el, set } = page(), look = mouseLook(el, () => {}, () => {});
  look.take();
  assert.equal(look.esc(), true); // the key came first
  assert.equal(look.held, false);
  assert.equal(look.esc(), true); // and freeing it counted as well
  assert.equal(look.esc(), false);
  look.take();
  set(null); // the browser kept the key
  assert.equal(frees(false, 1000, 1100), true);
  assert.equal(frees(false, 1000, 1600), false);
});
