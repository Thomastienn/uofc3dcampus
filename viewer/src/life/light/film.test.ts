import assert from "node:assert/strict";
import { test } from "node:test";
import { film } from "./film.ts";

const srgb = (l: number) => (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055);
/** A grey `ev` stops round middle grey, as the film shows it; the film's own +0.2 EV taken off first. */
const grey = (ev: number) => film.of(Array(3).fill((0.18 * 2 ** ev) / 1.1487)).map(srgb);

test("greys follow Ultra's colour table (data/ultra/lut.rgba16f)", () => {
  for (const [ev, want] of [[-3.21, 0.059], [-2.29, 0.123], [-1.36, 0.222], [-0.43, 0.373], [0.5, 0.565], [1.43, 0.724], [2.36, 0.839], [3.29, 0.92]])
    for (const v of grey(ev)) assert.ok(Math.abs(v - want) < 0.021, `${ev} EV: ${v}, not ${want}`);
});

test("black and blinding light stay in range", () => {
  for (const c of [[0, 0, 0], [1000, 1000, 1000], [50, 0, 0]]) for (const v of film.of(c)) assert.ok(v >= 0 && v <= 1);
});
