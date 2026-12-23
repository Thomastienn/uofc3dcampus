import { fill, grid } from "../campus/modes/territory.ts";
import { readBin } from "../bin.ts";
import { LAND } from "../map/ground/terrain.ts";

// Half-metre samples of the topmost map fill, stored as centimetres above the bare land (LAND).
// The LiDAR height is added at runtime so a hillside still has a smooth slope.
const W = 3600, H = 3500, X = -1100, Z = -900;
const col = (x: number) => 2 * (x - X), row = (z: number) => 2 * (z - Z);

export function bakeFooting(tiles: Iterable<{ fillPos: number[] }>) {
  const g = grid(W, H);
  const layers = new Map<number, number[]>();
  for (const { fillPos: p } of tiles) {
    for (let i = 0; i < p.length; i += 9) {
      const height = Math.round(100 * (p[i + 1] - LAND));
      const layer = layers.get(height) ?? layers.set(height, []).get(height)!;
      layer.push(col(p[i]), row(p[i + 2]), col(p[i + 3]), row(p[i + 5]), col(p[i + 6]), row(p[i + 8]));
    }
  }
  for (const [h, t] of [...layers].sort(([a], [b]) => a - b))
    for (let i = 0; i < t.length; i += 6) fill(g, h, t[i], t[i+1], t[i+2], t[i+3], t[i+4], t[i+5]);
  return g.cells;
}

export function footing(data: Uint8Array, x: number, z: number) {
  const i = Math.floor(col(x)), j = Math.floor(row(z));
  return data.length === W * H && i >= 0 && i < W && j >= 0 && j < H ? (data[j * W + i] + Math.round(100 * LAND)) / 100 : -0.08;
}

/** The same under whoever walks there: a kerb or a step is a short ramp, half a metre long. */
export function underfoot(data: Uint8Array, x: number, z: number) {
  const u = col(x) - 0.5, v = row(z) - 0.5, i = u - Math.floor(u), j = v - Math.floor(v);
  const at = (a: number, b: number) => footing(data, x + (a - i) / 2, z + (b - j) / 2);
  return (1 - j) * ((1 - i) * at(0, 0) + i * at(1, 0)) + j * ((1 - i) * at(0, 1) + i * at(1, 1));
}

export async function readFooting() {
  const { buf, body } = await readBin("/bin/footing.bin");
  return new Uint8Array(buf, body);
}
