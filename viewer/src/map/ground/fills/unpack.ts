// A Worker (load.ts): fetches the map's files and unpacks them on the ground, away from the page's thread, which only makes meshes of
// the result. It is told the ground and then the files, the most wanted first; it answers with each file's squares in that order.
import { readBin } from "../../../bin";
import { terrain, type TerrainFile } from "../terrain";
import { decode, RISE, type Drawn } from "./code";

export interface Ask { heights: TerrainFile | null; files: string[] }
/** A file's squares, each with its bounding sphere in steps of its positions; none and why, if it did not come. */
export interface Got { file: string; squares: (Drawn & { ball: number[] })[]; grid: number; upright: boolean; error?: string }

/** The sphere round a square's corners in metres from its middle: centre and radius. */
export function ball(pos: Int16Array, [sx, sy, sz]: number[]) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let a = 0; a < 3; a++) (lo[a] = Math.min(lo[a], pos[i + a])), (hi[a] = Math.max(hi[a], pos[i + a]));
  const s = [sx, sy, sz], mid = lo.map((v, a) => (v + hi[a]) / 2);
  return [...mid.map((v, a) => v * s[a]), Math.hypot(...lo.map((v, a) => ((hi[a] - v) / 2) * s[a]))];
}

if (typeof document === "undefined" && typeof self !== "undefined") // not when load.ts or a test imports it
  self.onmessage = async ({ data: { heights, files } }: MessageEvent<Ask>) => {
    const { y } = terrain(heights), send = postMessage as (m: Got, t?: Transferable[]) => void;
    const coming = files.map((f) => fetch(`/bin/${f}.bin`));
    for (const c of coming) c.catch(() => {}); // told of below, in its turn
    for (const [i, file] of files.entries()) try {
      const got = await readBin<Parameters<typeof decode>[0]["head"]>(coming[i]), { grid, looks } = got.head;
      const squares = decode(got, y).map((d) => ({ ...d, ball: ball(d.pos, [grid, RISE, grid]) }));
      send({ file, squares, grid, upright: looks[0]?.length === 3 }, squares.flatMap(({ pos, col, index }) => [pos.buffer, col.buffer, index.buffer] as ArrayBuffer[]));
    } catch (e) {
      send({ file, squares: [], grid: 1, upright: false, error: `${e}` });
    }
  };
