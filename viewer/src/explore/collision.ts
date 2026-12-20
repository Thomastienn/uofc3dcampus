// Outdoor movement and camera clearance share one overhead map, built once when the player enters.
import { fill, grid } from "../campus/modes/territory.ts";
import type { Built } from "../campus/scene";
import { exteriorKind } from "../ui/settings/models.ts";

type Triangles = (visit: (code: string, ax: number, az: number, bx: number, bz: number, cx: number, cz: number) => void) => void;
type Building = { id: string; entry: Pick<Built["entry"], "center" | "size" | "status"> };
export type CollisionWorld = ReturnType<typeof collisions>;

// Main campus including the west and north research buildings. Half-metre cells take 12 MiB.
const x0 = -1100, z0 = -900, step = 0.5;
const width = 1800, depth = 1750;
export const onCampus = (x: number, z: number) => x >= x0 && x < x0 + width && z >= z0 && z < z0 + depth;
const BODY = 0.52, CAMERA = 0.22;

/** Project roofs onto the ground. Keep the paths under skybridges and through the public art open. */
export function collisions(triangles: Triangles, buildings: Iterable<Building> = []) {
  const g = grid(width / step, depth / step), { w, h, cells } = g;
  const codes = [""], ids = new Map<string, number>();
  const id = (code: string) => ids.get(code) ?? ids.set(code, codes.push(code) - 1).get(code)!;
  const ix = (x: number) => (x - x0) / step, iz = (z: number) => (z - z0) / step;
  triangles((code, ax, az, bx, bz, cx, cz) => {
    if (exteriorKind(code) !== "buildings") return;
    fill(g, id(code), ix(ax), iz(az), ix(bx), iz(bz), ix(cx), iz(cz));
  });
  // A missing exterior still has its floors. Fall back to the layout box as in floorWatch.ts.
  for (const { id: code, entry } of buildings) {
    if (ids.has(code) || entry.status !== "placed") continue;
    const [x, z] = entry.center, [a, b] = entry.size;
    const l = ix(x - a / 2), r = ix(x + a / 2), t = iz(z - b / 2), u = iz(z + b / 2);
    fill(g, id(code), l, t, r, t, r, u);
    fill(g, id(code), l, t, l, u, r, u);
  }

  /** Shortest vector out of the nearest solid cell for a disc of radius r. Edges of the map count as walls. */
  function contact(x: number, z: number, r: number) {
    let nx = 0, nz = 0, best = r * r;
    const right = ix(x + r), bottom = iz(z + r);
    for (let j = Math.floor(iz(z - r)); j <= bottom; j++)
      for (let i = Math.floor(ix(x - r)); i <= right; i++) {
        if (i >= 0 && i < w && j >= 0 && j < h && !cells[j * w + i]) continue;
        const a = x - (x0 + i * step), b = z - (z0 + j * step);
        const dx = a - Math.min(step, Math.max(0, a)), dz = b - Math.min(step, Math.max(0, b));
        const d = dx * dx + dz * dz;
        if (d < best) best = d, nx = dx, nz = dz;
      }
    if (best === r * r) return null;
    const push = (r + 1e-6) / (Math.sqrt(best) || 1) - 1;
    return { x: nx * push, z: nz * push };
  }

  const clear = (x: number, z: number, r = BODY) => !contact(x, z, Math.max(1e-6, r));

  /** Displacement in metres. Small steps cannot cross a wall, even on a long frame. Resolve repeated
   *  contact at a corner before committing, so the next move always starts outside the buildings. */
  function move(x: number, z: number, dx: number, dz: number) {
    const n = Math.ceil(Math.hypot(dx, dz) / (BODY / 2));
    for (let i = 0; i < n; i++) {
      let a = x + dx / n, b = z + dz / n;
      for (let k = 0; k < 4; k++) {
        const push = contact(a, b, BODY);
        if (!push) { x = a; z = b; break; }
        a += push.x;
        b += push.z;
      }
    }
    return { x, z };
  }

  /** Clear fraction of the offset to the camera, checking the whole arm, even if its far end is clear. */
  function boom(x: number, z: number, dx: number, dz: number) {
    const n = Math.ceil(Math.hypot(dx, dz) / CAMERA);
    for (let i = 1; i <= n; i++) {
      if (clear(x + dx * i / n, z + dz * i / n, CAMERA)) continue;
      let lo = (i - 1) / n, hi = i / n;
      for (let k = 0; k < 5; k++) {
        const m = (lo + hi) / 2;
        if (clear(x + dx * m, z + dz * m, CAMERA)) lo = m;
        else hi = m;
      }
      return lo;
    }
    return 1;
  }

  /** Open a way through the roofs, e.g. under a canopy to its door. */
  function open(x: number, z: number, dx: number, dz: number) {
    const n = Math.ceil(Math.hypot(dx, dz) / step), r = 2 * BODY;
    for (let k = 0; k <= n; k++) {
      const a = x + dx * k / n, b = z + dz * k / n;
      for (let j = Math.floor(iz(b - r)); j <= iz(b + r); j++)
        for (let i = Math.floor(ix(a - r)); i <= ix(a + r); i++) if (i >= 0 && i < w && j >= 0 && j < h) cells[j * w + i] = 0;
    }
  }

  return { grid: { ...g, x0, z0, step, codes }, clear, move, boom, open };
}
