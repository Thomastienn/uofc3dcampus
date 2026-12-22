// Signal junctions: poles near each other share one clock (life/light/signals.ts). Pure, so node --test can load it.

/** One full signal cycle, s: each side gets half. */
export const CYCLE = 60;
/** One side's turn, s: green, then amber, then all red; the cross street gets the other half. */
export const GREEN = 24, AMBER = 4;
/** Poles closer than this (m) chain into one junction; campus junctions are 100 m+ apart, poles within one 30 m or so. */
const LINK = 35;
const APART = 60; // m: a signal this near a junction with poles belongs to it

/** Junctions of the signal poles at xz: [centre x, centre z, clock offset in s, farthest pole from the centre in m] each, the
 *  offset hashed from the centre. Clustered on the CPU, not a grid hash: a grid line through a junction would split its poles. */
export function junctions(xz: number[][]): number[][] {
  const root = xz.map((_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  xz.forEach((p, i) => xz.slice(0, i).forEach((q, j) => void (Math.hypot(p[0] - q[0], p[1] - q[1]) < LINK && (root[find(i)] = find(j)))));
  const sums = new Map<number, number[]>();
  xz.forEach((p, i) => {
    const s = sums.get(find(i)) ?? [0, 0, 0];
    sums.set(find(i), [s[0] + p[0], s[1] + p[1], s[2] + 1]);
  });
  return [...sums].map(([k, [x, z, n]]) => {
    const h = Math.sin(Math.round(x / n) * 12.9898 + Math.round(z / n) * 78.233) * 43758.5453;
    const r = Math.max(...xz.filter((_, i) => find(i) === k).map((p) => Math.hypot(p[0] - x / n, p[1] - z / n)));
    return [x / n, z / n, CYCLE * (h - Math.floor(h)), r];
  });
}

/** The junctions of the signals at xz (flat) that are not one of js: those the map draws no poles for, further out. */
export const farJunctions = (js: number[][], xz: number[] = []) =>
  junctions(xz.flatMap((x, i) => (i % 2 ? [] : [[x, xz[i + 1]]])).filter(([x, z]) => js.every((j) => Math.hypot(j[0] - x, j[1] - z) > APART)));
