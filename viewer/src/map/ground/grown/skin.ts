// A skeleton as triangles: round tapering tubes with the bark laid round them, and a square per card. Both are in order of importance,
// so a tree far off draws only the first part of each (near.ts), and the shader shrinks what is next to go (glsl.ts).
import * as THREE from "three";
import { isLeaf, overTrim } from "../../../life/nature/kinds.ts";
import type { Steps } from "../../../paced.ts";
import type { Crown, Rgb } from "./crown.ts";
import { BARK, CELL, type Habit } from "./habits.ts";
import { add, cross, dot, unit, type Skeleton, type V3 } from "./skeleton.ts";

/** m of bark in one repeat of its picture. */
const TILE = [1.5, 1.4, 1.1];
/** Sides of a tube with half thickness r (m). */
const sidesOf = (r: number) => (r > 0.11 ? 18 : r > 0.05 ? 10 : r > 0.022 ? 7 : r > 0.009 ? 5 : 3);
const byte = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v)));
/** Colours are kept as roots: a byte has too few steps for dark bark. */
const root = (v: number) => byte(Math.sqrt(v));

/** The wood. Attributes: woodSkin (the bark's place round and along, its row, how deep in the crown), rad (half thickness, m), color (roots).
 *  `sizes`: half thickness of each triangle in order, thickest first. */
export function* wood(s: Skeleton, c: Crown, h: Habit, r: () => number, model?: THREE.BufferGeometry): Steps<{ geo: THREE.BufferGeometry; sizes: Float32Array }> {
  const n = s.p.length, main = new Int32Array(n).fill(-1), pos: number[] = [], nor: number[] = [], skin: number[] = [], col: number[] = [], rad: number[] = [], tris: [number, number, number, number][] = [];
  for (let i = 0; i < n; i++) if (s.from[i] >= 0 && (main[s.from[i]] < 0 || s.r[i] > s.r[main[s.from[i]]])) main[s.from[i]] = i;
  const row = BARK[h.bark], tile = TILE[row], lobes = 4 + Math.floor(r() * 3), phase = r() * 6.283;
  for (let first = 0, done = 0; first < n; first++) {
    const f = s.from[first];
    if (f >= 0 && main[f] === first) continue; // on its parent's tube
    // the tube's points, from its foot inside the parent
    const line: { p: V3; r: number }[] = f >= 0 ? [{ p: s.p[f], r: Math.min(s.r[f] * 0.9, s.r[first] * 1.25) }] : [];
    for (let i = first; i >= 0; i = main[i]) line.push({ p: s.p[i], r: s.r[i] });
    if (line.length < 2) continue;
    let side: V3 | null = null, along = 0, k = 0;
    while (k < line.length - 1) {
      // as many sides as its thickness needs, fewer from where it is thinner
      const sides = sidesOf(line[k].r), start = pos.length / 3;
      let end = k + 1;
      while (end < line.length - 1 && sidesOf(line[end].r) === sides) end++;
      const mean = (line[k].r + line[end].r) / 2, round = Math.max(1, Math.round((6.283 * mean) / tile)), size = Math.max((6.283 * mean) / round, 0.12);
      for (let q = k; q <= end; q++) {
        const { p, r: R } = line[q], a = line[Math.max(0, q - 1)].p, b = line[Math.min(line.length - 1, q + 1)].p, d = unit(add(b, a, -1));
        side = unit(side ? add(side, d, -dot(side, d)) : cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
        const over = cross(d, side), tint = c.bark(p[1]);
        if (q > k) along += Math.hypot(...add(p, line[q - 1].p, -1)) / size;
        for (let i = 0; i <= sides; i++) {
          const t = (i / sides) * 6.283, o = add([side[0] * Math.cos(t), side[1] * Math.cos(t), side[2] * Math.cos(t)], over, Math.sin(t));
          // the trunk swells into its roots, and is never quite round
          const foot = f < 0 ? 1 + (0.24 + 0.08 * Math.cos(lobes * t + phase)) * Math.exp(-Math.max(0, p[1]) / 0.35) + 0.035 * Math.cos(2 * t + phase + p[1]) + 0.025 * Math.cos(5 * t - p[1] * 1.3) : 1;
          pos.push(...add(p, o, R * foot)), nor.push(...o), rad.push(R), skin.push((i / sides) * round, along);
          col.push(root(tint[0]), root(tint[1]), root(tint[2]), byte(row / 4));
        }
        if (q === end) continue;
        const w = sides + 1, z = start + (q - k) * w;
        for (let i = 0; i < sides; i++) tris.push([z + i, z + i + 1, z + i + w, R], [z + i + 1, z + i + w + 1, z + i + w, R]);
      }
      k = end;
    }
    if ((done += line.length) > 400) (done = 0), yield;
  }
  if (h.keep && model) {
    // an egg's own faces, as they are; thick, so that they stay at any distance
    const { position: P, normal: N, color: C } = model.attributes, idx = model.index!, [x, y, z, R] = h.keep;
    for (let f = 0; f < idx.count; f += 3) {
      const v = [0, 1, 2].map((k) => idx.getX(f + k)), c0 = overTrim([C.getX(v[0]), C.getY(v[0]), C.getZ(v[0])]);
      if (isLeaf(c0) || Math.hypot(...[P.getX, P.getY, P.getZ].map((get, k) => v.reduce((sum, i) => sum + get.call(P, i) / 3, 0) - [x, y, z][k])) > R) continue;
      const at = pos.length / 3;
      for (const i of v) pos.push(P.getX(i), P.getY(i), P.getZ(i)), nor.push(N.getX(i), N.getY(i), N.getZ(i)), rad.push(0.5), skin.push(P.getX(i), P.getY(i)), col.push(...c0.map(root), byte(row / 4));
      tris.push([at, at + 1, at + 2, 0.5]);
    }
  }
  tris.sort((a, b) => b[3] - a[3]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("normal", normals(nor));
  geo.setAttribute("woodSkin", new THREE.BufferAttribute(new Float32Array(skin), 2));
  geo.setAttribute("rad", new THREE.BufferAttribute(new Float32Array(rad), 1));
  geo.setAttribute("tint", new THREE.BufferAttribute(new Uint8Array(col), 4, true));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(tris.flatMap(([a, b, d]) => [a, b, d])), 1));
  return { geo, sizes: Float32Array.from(tris, (t) => t[3]) };
}
const normals = (v: number[]) => {
  const out = new Int8Array((v.length / 3) * 4);
  for (let i = 0; i < v.length / 3; i++) for (let k = 0; k < 3; k++) out[4 * i + k] = Math.round(127 * v[3 * i + k]);
  return new THREE.BufferAttribute(out, 4, true);
};

/** The cards, in an order that thins the crown evenly. Attributes: position (the card's foot, where it shrinks to), reach (m from there to
 *  the corner, over REACH; w: its place in the order), leafAt (its place on the sheet, how open to the sky, a random number of its own), tint
 *  (roots; w: 1 on evergreen needles, 0.5 on berries). */
export const REACH = 4;
export function leaves(s: Skeleton, c: Crown, h: Habit, evergreen: boolean, r: () => number): THREE.BufferGeometry {
  const cards = s.cards, n = cards.length, span = c.y1 - c.y0, order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const pos = new Float32Array(n * 12), reach = new Int16Array(n * 16), nor: number[] = [], at = new Uint8Array(n * 16), tint = new Uint8Array(n * 16), index = new Uint32Array(n * 6);
  const paint = (rgb: Rgb) => rgb.map(root);
  const leaf = paint(c.leaf), fruit = paint(c.fruit ?? c.leaf);
  order.forEach((k, i) => {
    const { p, along, side, long, wide, fruit: berry } = cards[k], cell = berry ? CELL.berries : CELL[h.leaf], own = byte(r());
    // lit as part of the crown, and as the flat thing it is
    const mid = add(p, along, long / 2), t = Math.min(1, Math.max(0, (mid[1] - c.y0) / span)), flat = Math.hypot(mid[0], mid[2]), out = Math.min(1, flat / c.reach(t, Math.atan2(mid[2], mid[0])));
    const cone = !!h.whorl, face = unit(cross(side, along)), sky = face[1] < 0 ? -1 : 1;
    const crown: V3 = unit(cone ? [mid[0] / (flat || 1), 0.55, mid[2] / (flat || 1)] : [(mid[0] / (flat || 1)) * out, 1.7 * t - 0.45, (mid[2] / (flat || 1)) * out]);
    let clump: V3 = [0, 0, 0], least = Infinity;
    for (const o of s.clumps) {
      const v = add(mid, o, -1), d = Math.hypot(...v);
      if (d < least) (least = d), (clump = unit(v));
    }
    if (least < Infinity) for (const k of [0, 1, 2]) crown[k] = 0.55 * crown[k] + 0.8 * clump[k]; // each clump is lit as one
    const e = unit(add([crown[0] * 0.65, crown[1] * 0.65, crown[2] * 0.65], face, 0.75 * sky)), open = byte(Math.min(1, 0.12 + 0.6 * out ** 2.2 + 0.35 * t * t) * (0.8 + 0.3 * clump[1]));
    for (let q = 0; q < 4; q++) {
      const x = q === 1 || q === 2 ? 1 : 0, y = q > 1 ? 1 : 0, j = 4 * i + q, corner = add([along[0] * long * y, along[1] * long * y, along[2] * long * y], side, wide * (x - 0.5));
      pos.set(p, 3 * j);
      reach.set([...corner.map((v) => Math.round((v / REACH) * 32767)), Math.round((i / n) * 32767)], 4 * j);
      // bulging, so light rolls over a card
      nor.push(...unit(add(add(e, side, 0.5 * (x - 0.5)), along, 0.5 * (y - 0.4))));
      at.set([byte(((cell % 4) + 0.01 + 0.98 * x) / 4), byte(((cell >> 2) + 0.01 + 0.98 * y) / 2), open, own], 4 * j);
      tint.set([...(berry ? fruit : leaf), berry ? 128 : evergreen ? 255 : 0], 4 * j);
    }
    index.set([0, 1, 2, 0, 2, 3].map((q) => 4 * i + q), 6 * i);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", normals(nor));
  geo.setAttribute("reach", new THREE.BufferAttribute(reach, 4, true));
  geo.setAttribute("leafAt", new THREE.BufferAttribute(at, 4, true));
  geo.setAttribute("tint", new THREE.BufferAttribute(tint, 4, true));
  return geo.setIndex(new THREE.BufferAttribute(index, 1));
}
