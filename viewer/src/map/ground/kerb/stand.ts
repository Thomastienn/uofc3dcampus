// How high the things beside a kerb stand: a bank or a stone lies over the ground they were placed on. kerbs.ts bakes it, dressing.ts
// raises them by it while the kerbs show. Pure.
import type { Mesh } from "./shape.ts";

/** By place ("x,z" as scenery.bin has them): m over the terrain of the bank or stone there. */
export type Stands = Record<string, number>;
export const standKey = (x: number, z: number) => `${x},${z}`;

const CELL = 2, FOOT = 0.2; // m: of the lookup; round a thing's middle, where its foot would show under it on a slope

/** The highest of some triangles at a point, -Infinity where there is none. */
export function topOf(meshes: Mesh[]) {
  const by = new Map<string, number[][]>(), at = (v: number) => Math.floor(v / CELL);
  for (const { pos } of meshes)
    for (let i = 0; i < pos.length; i += 9) {
      const t = pos.slice(i, i + 9), xs = [t[0], t[3], t[6]], zs = [t[2], t[5], t[8]];
      for (let a = at(Math.min(...xs)); a <= at(Math.max(...xs)); a++) for (let b = at(Math.min(...zs)); b <= at(Math.max(...zs)); b++) by.get(`${a},${b}`)?.push(t) ?? by.set(`${a},${b}`, [t]);
    }
  return (x: number, z: number) => {
    let top = -Infinity;
    for (const [ax, ay, az, bx, by_, bz, cx, cy, cz] of by.get(`${at(x)},${at(z)}`) ?? []) {
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue; // upright
      const p = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, q = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (p >= -1e-4 && q >= -1e-4 && p + q <= 1.0001) top = Math.max(top, p * ay + q * by_ + (1 - p - q) * cy);
    }
    return top;
  };
}

/** For each place on a bank or a stone, how high to stand. */
export function stands(places: { x: number; z: number }[], stones: Mesh[], banks: Mesh[], ground: (x: number, z: number) => number): Stands {
  const stone = topOf(stones), bank = topOf(banks), out: Stands = {};
  for (const { x, z } of places) {
    const top = Math.max(stone(x, z), bank(x, z));
    if (top === -Infinity) continue;
    const round = [[FOOT, 0], [-FOOT, 0], [0, FOOT], [0, -FOOT]].map(([a, b]) => bank(x + a, z + b)).filter(Number.isFinite);
    out[standKey(x, z)] = +(Math.min(top, ...round) - ground(x, z)).toFixed(3);
  }
  return out;
}
