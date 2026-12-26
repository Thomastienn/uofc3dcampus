// What a tree model says of its tree: the shape of its crown, its trunk, and its colours.
import type * as THREE from "three";
import { reachOf } from "../instancing/foliage.ts";
import { isFruit, isLeaf, overTrim } from "../../../life/nature/kinds.ts";

export type Rgb = [number, number, number];
/** m and linear colours. reach: how far the crown is from the trunk at height t (0..1 of the crown) and angle a. */
export interface Crown { y0: number; y1: number; wide: number; reach: (t: number, a: number) => number; top: number; trunk: number; leaf: Rgb; fruit: Rgb | null; bark: (y: number) => Rgb }

const BANDS = 12;
export function crownOf(geo: THREE.BufferGeometry): Crown {
  const { position: p, color } = geo.attributes, idx = geo.index!, spots: number[][] = [], wood: { y: number; c: Rgb }[] = [];
  const leaf = [0, 0, 0, 0], fruit = [0, 0, 0, 0];
  let y0 = Infinity, y1 = -Infinity, top = 0, trunk = 0;
  for (let f = 0; f < idx.count; f += 3) {
    const v = [0, 1, 2].map((k) => idx.getX(f + k)), at = v.map((i) => [p.getX(i), p.getY(i), p.getZ(i)]);
    const c = [...overTrim([color.getX(v[0]), color.getY(v[0]), color.getZ(v[0])])] as Rgb, mid = [0, 1, 2].map((k) => (at[0][k] + at[1][k] + at[2][k]) / 3);
    const sum = isLeaf(c) ? leaf : isFruit(c) ? fruit : null;
    for (const [, y] of at) top = Math.max(top, y);
    if (sum) {
      for (const k of [0, 1, 2]) sum[k] += c[k];
      sum[3]++, spots.push(mid, ...at);
      for (const [, y] of at) (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
    } else {
      wood.push({ y: mid[1], c });
      for (const [x, y, z] of at) if (y < 0.05) trunk = Math.max(trunk, Math.hypot(x, z));
    }
  }
  if (!spots.length) (y0 = 0), (y1 = top);
  const mean = ([r, g, b, n]: number[]): Rgb => [r / n, g / n, b / n];
  const bands = Array.from({ length: BANDS }, (_, i) => {
    const y = ((i + 0.5) / BANDS) * top, near = [...wood].sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y)).slice(0, 6);
    return mean(near.reduce((s, { c }) => [s[0] + c[0], s[1] + c[1], s[2] + c[2], s[3] + 1], [0, 0, 0, 0]));
  });
  return {
    y0, y1, top, trunk: trunk / 1.25, wide: Math.max(...spots.map(([x, , z]) => Math.hypot(x, z)), 0), reach: reachOf(spots, y0, Math.max(0.1, y1 - y0)),
    leaf: leaf[3] ? mean(leaf) : [0.1, 0.2, 0.05], fruit: fruit[3] ? mean(fruit) : null,
    bark(y) {
      const at = Math.min(BANDS - 1.001, Math.max(0, (y / top) * BANDS - 0.5)), i = Math.floor(at);
      return [0, 1, 2].map((k) => bands[i][k] + (at - i) * (bands[i + 1][k] - bands[i][k])) as Rgb;
    },
  };
}
