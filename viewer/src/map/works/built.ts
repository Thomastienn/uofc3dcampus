// Where buildings stand, as a coarse grid small enough to send with the scenery: bake/ground.ts writes it, the site kit (kit.ts) keeps
// clear of it. Pure.
import { under } from "../../campus/modes/territory.ts";
import { triangulate } from "../../geometry.ts";

const X0 = -1400, Z0 = -1000, W = 1200, H = 1000, CELL = 2; // m: the main campus and the university's land west of it

/** Lengths of the runs of cells, free then built by turns, row by row. rings: outlines; tris: world x, z of three corners each. */
export function gridOf(rings: [number, number][][], tris: number[][]): number[] {
  const on = new Uint8Array(W * H), u = (v: number, o: number) => (v - o) / CELL;
  for (const t of [...rings.flatMap((r) => triangulate([r]).map((t) => t.flat())), ...tris])
    under(W, H, (i) => void (on[i] = 1), u(t[0], X0), u(t[1], Z0), u(t[2], X0), u(t[3], Z0), u(t[4], X0), u(t[5], Z0));
  const runs: number[] = [];
  for (let i = 0, was = 0, n = 0; i <= on.length; i++) {
    if (i < on.length && on[i] === was) { n++; continue; }
    runs.push(n), (n = 1), (was = on[i]);
  }
  return runs;
}

/** Whether a building stands at a spot; nothing is known off the grid. */
export function gridReader(runs: number[]) {
  const on = new Uint8Array(W * H);
  let at = 0;
  runs.forEach((n, k) => (k % 2 && on.fill(1, at, at + n), (at += n)));
  return (x: number, z: number) => {
    const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL);
    return i >= 0 && i < W && j >= 0 && j < H && !!on[j * W + i];
  };
}
