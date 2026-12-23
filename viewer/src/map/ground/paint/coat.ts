// Lays painted shapes on the drawn ground with few triangles: ../terrain.ts drape() cuts along every facet of the ground, which for
// thin lines more than doubles them. Pure.
import type { Color, Point } from "../../../../../schema/floorplan";
import { Batch } from "../../../geometry.ts";
import type { Terrain } from "../terrain.ts";

const LEVEL = 0.005; // m a side of a shape may leave the ground: half the paint's height over its fill (osmGround.ts)
const dist = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]), at = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** Where along a -> b (0..1) the ground is furthest off the straight line between its ends, and how far. */
function bend(a: Point, b: Point, y: Terrain["y"]) {
  const n = Math.ceil(dist(a, b) * 2), ya = y(...a), yb = y(...b);
  let k = 0, off = 0;
  for (let i = 1; i < n; i++) { const d = Math.abs(y(...at(a, b, i / n)) - ya - ((yb - ya) * i) / n); if (d > off) (off = d), (k = i / n); }
  return { k, off };
}

/** A shape as pieces that each lie on the ground: a strip is cut across where the ground bends most; null for another shape that does not lie flat. */
export function lay(ring: Point[], y: Terrain["y"]): Point[][] | null {
  const worst = ring.map((a, i) => bend(a, ring[(i + 1) % ring.length], y)).reduce((m, b) => (b.off > m.off ? b : m));
  if (worst.off <= LEVEL) return [ring];
  if (ring.length !== 4) return null;
  const [a, b, c, d] = dist(ring[0], ring[1]) > dist(ring[1], ring[2]) ? ring : [...ring.slice(1), ring[0]]; // a -> b and d -> c the long sides
  const long = [bend(a, b, y), bend(d, c, y)].reduce((m, e) => (e.off > m.off ? e : m));
  if (long.off <= LEVEL) return null;
  const p = at(a, b, long.k), q = at(d, c, long.k), one = lay([a, p, q, d], y), two = lay([p, b, c, q], y);
  return one && two && [...one, ...two];
}

/** Adds a shape `over` m above the ground to a tile that is already draped. */
export function coat(tile: Batch, ring: Point[], over: number, color: Color, ground: Terrain) {
  const b = new Batch({ mpp: 1, origin: [0, 0] }), pieces = lay(ring, ground.y);
  for (const p of pieces ?? [ring]) b.fill([p], over, color);
  const { pos, col } = pieces ? { pos: b.fillPos.map((v, i, p) => (i % 3 === 1 ? v + ground.y(p[i - 1], p[i + 1]) : v)), col: b.fillCol } : ground.drape(b.fillPos, b.fillCol);
  for (const v of pos) tile.fillPos.push(v);
  for (const v of col) tile.fillCol.push(v);
}
