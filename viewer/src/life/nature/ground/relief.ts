// The small tiling relief of the ground near the eye, made on the CPU so it costs no download: one layer per surface, each texel its
// slope (r, g: along x and z), its height (b) and its tone (a), height and tone 0.5 on average so a far mip changes nothing. Pure.
import type { Steps } from "../../../paced.ts";
import { fbm, rand } from "../../noise.ts";

/** Texels a side of a layer. */
export const SIZE = 512;
/** Metres a side of each layer's tile, in the order of the layers. */
export const TILE = { stones: 1.5, concrete: 1.3, blades: 1.2, tufts: 5.3 };
/** The slope 255 stands for; 0 is as much the other way. */
export const STEEP = 1.5;

const wrap = (i: number) => i & (SIZE - 1);
const at = (x: number, y: number) => wrap(y) * SIZE + wrap(x);

/** Crushed stone in asphalt: packed stones of about 12 mm, some proud of the binder and some worn under it. */
function stones() {
  const CELL = 4, n = SIZE / CELL, r = rand(5), sx = Float32Array.from({ length: n * n }, r), sy = Float32Array.from({ length: n * n }, r);
  const proud = Float32Array.from({ length: n * n }, r), shade = Float32Array.from({ length: n * n }, r);
  const h = new Float32Array(SIZE * SIZE), tone = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
      let f1 = 1e9, f2 = 1e9, best = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const k = ((cy + j + n) % n) * n + ((cx + i + n) % n), d = Math.hypot((cx + i + sx[k]) * CELL - x, (cy + j + sy[k]) * CELL - y);
          if (d < f1) (f2 = f1), (f1 = d), (best = k);
          else if (d < f2) f2 = d;
        }
      const dome = Math.min(1, (f2 - f1) / 2.2);
      h[y * SIZE + x] = dome * (0.35 + 0.65 * proud[best]);
      tone[y * SIZE + x] = 0.5 + (shade[best] ** 2 - 0.33) * dome;
    }
  return { h, tone, deep: 0.0035 };
}

/** Broomed concrete: fine sand, faint brush lines along x, a few pits. */
function concrete() {
  const r = rand(9), sand = Float32Array.from({ length: SIZE * SIZE }, r), h = new Float32Array(SIZE * SIZE), tone = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    let run = 0;
    for (let i = -24; i < 24; i++) run += sand[at(i, y)];
    for (let x = 0; x < SIZE; x++) {
      const grain = (sand[at(x, y)] * 2 + sand[at(x + 1, y)] + sand[at(x - 1, y)] + sand[at(x, y + 1)] + sand[at(x, y - 1)]) / 6;
      h[y * SIZE + x] = 0.5 + 0.7 * (grain - 0.5) + 1.6 * (run / 48 - 0.5);
      tone[y * SIZE + x] = 0.5 + 0.9 * (grain - 0.5) + 0.8 * (run / 48 - 0.5);
      run += sand[at(x + 24, y)] - sand[at(x - 24, y)];
    }
  }
  for (let i = 0; i < 500; i++) {
    const x = Math.floor(r() * SIZE), y = Math.floor(r() * SIZE), d = 1 + r();
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (Math.hypot(u, v) <= d) (h[at(x + u, y + v)] -= 0.5), (tone[at(x + u, y + v)] -= 0.3);
  }
  return { h, tone, deep: 0.0016 };
}

/** Mown grass from above: thousands of short leaves lying over each other, dark gaps between them. */
function blades() {
  const r = rand(21), h = new Float32Array(SIZE * SIZE), tone = new Float32Array(SIZE * SIZE).fill(0.25);
  for (let b = 0; b < 15000; b++) {
    const a = r() * Math.PI * 2, long = 9 + 17 * r(), wide = 0.7 + 0.6 * r(), bend = (r() - 0.5) * 0.06, foot = 0.1 + 0.25 * r(), tip = 0.55 + 0.45 * r(), own = r();
    let x = r() * SIZE, y = r() * SIZE, dir = a;
    for (let s = 0; s < long; s++) {
      const t = s / long, w = wide * (1 - t * t * 0.8), up = foot + (tip - foot) * t;
      for (let v = Math.floor(y - w); v <= Math.ceil(y + w); v++)
        for (let u = Math.floor(x - w); u <= Math.ceil(x + w); u++) {
          const off = Math.abs((u - x) * Math.sin(dir) - (v - y) * Math.cos(dir)), k = at(u, v), top = up - 0.12 * off;
          if (off <= w && top > h[k]) (h[k] = top), (tone[k] = 0.3 + 0.45 * own + 0.2 * t);
        }
      (x += Math.cos(dir)), (y += Math.sin(dir)), (dir += bend);
    }
  }
  return { h, tone, deep: 0.007 };
}

/** The swell of a lawn: thick and thin spots of a hand's breadth to a stride. */
function tufts() {
  const a = fbm(SIZE, 71), b = fbm(SIZE, 72), c = fbm(SIZE / 4, 73);
  // a few octaves finer: the same noise again, four times as small
  const fine = (x: number, y: number) => c[(y & (SIZE / 4 - 1)) * (SIZE / 4) + (x & (SIZE / 4 - 1))];
  const h = a.map((v, i) => 0.55 * v + 0.45 * fine(i % SIZE, Math.floor(i / SIZE))), tone = b.map((v, i) => 0.6 * v + 0.4 * fine(Math.floor(i / SIZE), i % SIZE));
  return { h, tone, deep: 0.36 }; // four times too steep, to use the bytes: turf.ts takes a quarter
}

/** Every layer's texels, one after the other; in steps of some 50 ms (paced.ts). */
export function* relief(): Steps<Uint8Array<ArrayBuffer>> {
  const out = new Uint8Array(4 * SIZE * SIZE * 4), byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (const [layer, make] of [stones, concrete, blades, tufts].entries()) {
    const { h, tone, deep } = make();
    yield;
    const mean = (a: Float32Array) => a.reduce((s, v) => s + v, 0) / a.length, mh = mean(h), mt = mean(tone), step = (2 * Object.values(TILE)[layer]) / SIZE;
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const i = y * SIZE + x, o = 4 * (layer * SIZE * SIZE + i);
        out[o] = byte(0.5 + (0.5 * deep * (h[at(x + 1, y)] - h[at(x - 1, y)])) / step / STEEP);
        out[o + 1] = byte(0.5 + (0.5 * deep * (h[at(x, y + 1)] - h[at(x, y - 1)])) / step / STEEP);
        out[o + 2] = byte(0.5 + h[i] - mh);
        out[o + 3] = byte(0.5 + tone[i] - mt);
      }
    yield;
  }
  return out;
}
