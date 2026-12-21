import assert from "node:assert/strict";
import { test } from "node:test";
import { HOLD, REST, softMoves } from "./softMoves.ts";

/** A device that draws a full frame in `full` ms and one with fewer pixels in `fewer`; move(n) drags for n frames and says which were soft. */
function device(full: number, fewer: number, busy = true) {
  const s = softMoves();
  let now = 1000;
  return {
    s,
    now: () => now,
    wait: (ms: number) => void (now += ms),
    move: (n: number) => Array.from({ length: n }, (_, i) => {
      const dt = s.at(now) ? fewer : full;
      now += dt;
      s.moved(now, i ? dt : null, busy);
      return s.at(now);
    }),
  };
}

test("a fast GPU never drops, not even over a few long frames", () => {
  const d = device(16.7, 10);
  assert.ok(!d.move(500).includes(true));
  for (let i = 0; i < 5; i++) d.wait(20), d.s.moved(d.now(), 200, true);
  assert.ok(!d.move(500).includes(true));
});

test("slow frames that the GPU did not cause never drop", () => assert.ok(!device(40, 40, false).move(500).includes(true)));

test("a slow GPU drops once in a move, is full as soon as the camera rests, and starts the next move with fewer pixels", () => {
  const d = device(32, 20), soft = d.move(200);
  assert.equal(soft.indexOf(true), 12);
  assert.ok(!soft.slice(12).includes(false));
  d.wait(REST + 1);
  assert.equal(d.s.at(d.now()), false);
  assert.ok(!d.move(50).includes(false));
});

test("where fewer pixels do not help, it goes back to full resolution and stays there", () => {
  const soft = device(32, 31).move(500);
  assert.equal(soft.filter(Boolean).length, 12);
});

test("full resolution is measured again after the hold, only as a move starts", () => {
  const d = device(32, 20);
  d.move(20);
  assert.ok(!d.move(Math.ceil(HOLD / 20) + 50).includes(false));
  d.wait(REST + 1);
  assert.equal(d.move(5).includes(true), false);
});
