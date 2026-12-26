// The blades' two draws (blades.ts): the whole ground is cut into square cells, and a draw is one copy of the same numbered blades per
// cell in view. Where blade n of a cell stands comes from the cell and n alone (sward.ts), so it stays put as the eye moves. Pure.

/** cell: m a side; reach: m from the eye its cells end; blades: numbered blades a cell; from, to: their ranks, 0..1 over both draws, the
 *  low ones being those still there far off; steps: levels between a blade's root and tip; flowers a cell. */
export type Layer = { cell: number; reach: number; blades: number; from: number; to: number; steps: number; flowers: number };
const FAR = 70, NEAR = 730; // blades a m²
export const LAYERS: Layer[] = [
  { cell: 2, reach: 30, blades: FAR * 4, from: 0, to: FAR / (FAR + NEAR), steps: 0, flowers: 0 },
  { cell: 1, reach: 10, blades: NEAR, from: FAR / (FAR + NEAR), to: 1, steps: 1, flowers: 5 },
];
/** A flower's number, from here up; its head's corners are at height HEAD, the middle one at side MIDDLE. */
export const FLOWER = 4096, HEAD = 2, MIDDLE = 9;
const PETALS = 6;

/** Per vertex: its blade's number and rank, the side of the blade it is on (-1..1) and its height up it (0..1). */
export function cellShape({ blades, from, to, steps, flowers }: Layer) {
  const v: number[] = [], index: number[] = [];
  const leaf = (id: number, rank: number, levels: number) => {
    const n = v.length / 4;
    for (let k = 0; k <= levels; k++) v.push(id, rank, -1, k / (levels + 1), id, rank, 1, k / (levels + 1));
    v.push(id, rank, 0, 1);
    for (let k = 0; k < levels; k++) index.push(n + 2 * k, n + 2 * k + 1, n + 2 * k + 2, n + 2 * k + 2, n + 2 * k + 1, n + 2 * k + 3);
    index.push(n + 2 * levels, n + 2 * levels + 1, n + 2 * levels + 2);
  };
  for (let i = 0; i < blades; i++) leaf(i, from + ((to - from) * (i + 0.5)) / blades, steps);
  for (let i = 0; i < flowers; i++) {
    const id = FLOWER + i, rank = (i + 0.5) / flowers;
    leaf(id, rank, 0);
    const n = v.length / 4;
    v.push(id, rank, MIDDLE, HEAD);
    for (let k = 0; k < PETALS; k++) v.push(id, rank, k / PETALS, HEAD), index.push(n, n + 1 + k, n + 1 + ((k + 1) % PETALS));
  }
  return { at: new Float32Array(v), index: new Uint16Array(index) };
}

/** Cells within reach at once, at most. */
export const most = ({ cell, reach }: Layer) => (2 * Math.ceil(reach / cell) + 1) ** 2;

/** Write the cells of a layer round x, z that `seen` keeps (given a cell's middle and half-diagonal, m) as column, row and size; how many. */
export function cellsRound({ cell, reach }: Layer, x: number, z: number, seen: (x: number, z: number, r: number) => boolean, out: Float32Array) {
  const n = Math.ceil(reach / cell), ci = Math.floor(x / cell), cj = Math.floor(z / cell), r = cell * Math.SQRT1_2;
  let k = 0;
  for (let j = cj - n; j <= cj + n; j++)
    for (let i = ci - n; i <= ci + n; i++) {
      const mx = (i + 0.5) * cell, mz = (j + 0.5) * cell;
      if (Math.hypot(mx - x, mz - z) > reach + r || !seen(mx, mz, r)) continue;
      out.set([i, j, cell], 3 * k++);
    }
  return k;
}
