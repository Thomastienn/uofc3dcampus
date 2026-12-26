import { test } from "node:test";
import assert from "node:assert/strict";
import { secondFinger } from "./secondFinger.ts";

test("a button tapped while the joystick is held is clicked once; a lone tap is left to the browser", () => {
  const page = new EventTarget();
  let clicks = 0;
  const button = { closest: () => button, click: () => clicks++ }, stick = { closest: () => null };
  const send = (type: string, touches: number, target: unknown, clientY = 0) => {
    const e = Object.assign(new Event(type, { cancelable: true }), { touches: { length: touches }, changedTouches: [{ identifier: target === button ? 1 : 0, target, clientX: 0, clientY }] });
    page.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const stop = secondFinger(page);
  send("touchstart", 1, button);
  assert.equal(send("touchend", 0, button), false);
  assert.equal(clicks, 0);
  send("touchstart", 1, stick);
  send("touchstart", 2, button);
  assert.equal(send("touchend", 1, button), true);
  assert.equal(clicks, 1);
  send("touchstart", 2, button);
  send("touchend", 1, stick); // the thumb lets go first
  send("touchend", 0, button);
  assert.equal(clicks, 2);
  send("touchstart", 1, stick);
  send("touchstart", 2, button);
  send("touchend", 1, button, 40); // scrolled the list the button is in
  assert.equal(clicks, 2);
  stop();
});
