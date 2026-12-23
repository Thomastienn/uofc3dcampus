import type { Point } from "../../../../schema/floorplan";

/** Which of `n` boxes may touch a given one, in their own order: a scan over all of them finds the same, but looks at each.
 *  `box(i)`: any two corners of box i. */
export function nearby(n: number, box: (i: number) => ArrayLike<number>, size = 3) {
  const cells = new Map<number, number[]>(), asked = new Uint32Array(n), cell = (v: number) => Math.floor(v / size);
  let ask = 0;
  const key = (i: number, j: number) => i + j * 65536;
  for (let k = 0; k < n; k++) {
    const { 0: ax, 1: az, 2: bx, 3: bz } = box(k);
    const i1 = cell(Math.max(ax, bx)), j1 = cell(Math.max(az, bz));
    for (let j = cell(Math.min(az, bz)); j <= j1; j++) for (let i = cell(Math.min(ax, bx)); i <= i1; i++) {
      const c = cells.get(key(i, j));
      if (c) c.push(k);
      else cells.set(key(i, j), [k]);
    }
  }
  /** Those that may lie within `pad` of the box from (ax, az) to (bx, bz). */
  return (ax: number, az: number, bx: number, bz: number, pad = 0) => {
    const i0 = cell(Math.min(ax, bx) - pad), i1 = cell(Math.max(ax, bx) + pad), j0 = cell(Math.min(az, bz) - pad), j1 = cell(Math.max(az, bz) + pad);
    if (i0 === i1 && j0 === j1) return cells.get(key(i0, j0)) ?? [];
    const out: number[] = [];
    ask++;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const k of cells.get(key(i, j)) ?? []) if (asked[k] !== ask) asked[k] = ask, out.push(k);
    return out.sort((a, b) => a - b);
  };
}

/** `inside` (geometry.ts) of one ring asked again and again: only the edges level with the point are looked at. A corridor's outline has thousands. */
export function within(ring: Point[], band = 0.5) {
  const low = ring.reduce((m, p) => Math.min(m, p[1]), Infinity), bands: number[][] = [], at = (z: number) => Math.floor((z - low) / band);
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = at(ring[i][1]), b = at(ring[j][1]);
    for (let k = Math.min(a, b); k <= Math.max(a, b); k++) (bands[k] ??= []).push(i);
  }
  return (x: number, z: number) => {
    let hit = false;
    for (const i of bands[at(z)] ?? []) {
      const [xi, zi] = ring[i], [xj, zj] = ring[i ? i - 1 : ring.length - 1];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
    }
    return hit;
  };
}
