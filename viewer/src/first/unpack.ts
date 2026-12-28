// A Worker: fetches the files the map is drawn from and unpacks them, away from the page's thread, which only makes meshes of the result.
// index.html starts it with what the first view shows, before the app's code is in; unpacked.ts takes its answers and asks for the rest.
import { readBin } from "../bin";
import { topsFirst, unpackShapes, type Block, type PlainHead } from "../campus/exteriors/shapes";
import { decode, RISE, type Drawn } from "../map/ground/fills/code";
import { decodeTerrain, terrain, type TerrainBin } from "../map/ground/terrain";

/** The ground: its heights (terrain.ts) and the surface they make. */
export type Land = ReturnType<typeof readLand>;
/** The plain city (campus/exteriors/plain.ts): in both blocks, shape i is of building codes[i]. */
export interface City { codes: string[]; walls: Block; feet: Block }
/** A map file's squares, each with its bounding sphere in metres from its middle: centre and radius. */
export interface Fills { squares: (Drawn & { ball: number[] })[]; grid: number; upright: boolean }
/** What each of data/bin/'s files comes as. */
export interface Files { terrain: Land; plain: City; ground: Fills; mouths: Fills; ground_far: Fills; paint: Fills; upright: Fills; stops: Fills }
export type File = keyof Files;
/** A file unpacked, or why it did not come. */
export interface Answer { file: File; got?: Files[File]; error?: string }

/** The sphere round a square's corners. */
export function ball(pos: Int16Array, [sx, sy, sz]: number[]) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let a = 0; a < 3; a++) (lo[a] = Math.min(lo[a], pos[i + a])), (hi[a] = Math.max(hi[a], pos[i + a]));
  const s = [sx, sy, sz], mid = lo.map((v, a) => (v + hi[a]) / 2);
  return [...mid.map((v, a) => v * s[a]), Math.hypot(...lo.map((v, a) => ((hi[a] - v) / 2) * s[a]))];
}

const readLand = (bin: TerrainBin) => {
  const heights = decodeTerrain(bin);
  return { heights, mesh: terrain(heights).mesh() };
};
let ground: Promise<Land> | undefined;
/** Read once: every other map file lies on it. */
const land = () => (ground ??= readBin<TerrainBin["head"]>("/bin/terrain.bin").then(readLand));

async function unpack(file: File): Promise<Files[File]> {
  if (file === "terrain") return land();
  const bin = readBin<never>(`/bin/${file}.bin`);
  if (file === "plain") {
    const { buf, head, body }: { buf: ArrayBuffer; head: PlainHead; body: number } = await bin;
    const [walls, feet] = unpackShapes(head.codes.flatMap(([, a, b, c, d]): [number, number][] => [[a, b], [c, d]]), new Uint8Array(buf, body));
    return { codes: head.codes.map(([code]) => code), walls: topsFirst(walls), feet };
  }
  // without the terrain the campus is flat
  const [got, on] = await Promise.all([bin as Promise<Parameters<typeof decode>[0]>, land().catch(() => null)]), { grid, looks } = got.head;
  return { squares: decode(got, terrain(on?.heights).y).map((d) => ({ ...d, ball: ball(d.pos, [grid, RISE, grid]) })), grid, upright: looks[0]?.length === 3 };
}

/** The buffers of an answer that go to the page whole: all but the heights, which the next files lie on. */
const handed = (got: Files[File]): ArrayBufferLike[] => ("mesh" in got ? Object.values(got.mesh) : "squares" in got ? got.squares.flatMap(({ pos, col, index }) => [pos, col, index]) : [got.walls, got.feet].flatMap((b) => Object.values(b))).map((a) => a.buffer);

if (typeof document === "undefined" && typeof self !== "undefined") // not when a test imports it
  self.onmessage = ({ data }: MessageEvent<File[]>) => {
    const send = postMessage as (m: Answer, t?: ArrayBufferLike[]) => void;
    for (const file of data) unpack(file).then((got) => send({ file, got }, handed(got)), (e) => send({ file, error: `${e}` }));
  };
