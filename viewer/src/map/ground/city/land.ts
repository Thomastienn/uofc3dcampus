// The lie of the land round campus on High, to the edge of the far aerial: Nose Hill, the Bow valley, the hills in the west (data/images/city_land.bin from
// scripts/fetch_city_land.py, LiDAR). The campus window keeps its own finer ground (terrain.ts); without this all past it was flat.
import * as THREE from "three";
import { LAND } from "../terrain.ts";
import { SAT_FAR_RECT } from "../satellite.ts";

type Y = (x: number, z: number) => number;
const [X, Z, W, D] = SAT_FAR_RECT;
/** The campus window, x0, z0, x1, z1 (terrain.json's tin). */
const OWN = [-1473, -1268, 1023, 1868];
/** Share of the land over which it runs out into the flat rest at the rim. */
const RIM = 0.1;

/** Inside the campus window, more than `by` m from its edge. */
const own = (x: number, z: number, by = 0) => x > OWN[0] + by && z > OWN[1] + by && x < OWN[2] - by && z < OWN[3] - by;

/** The heights (dm, a square grid over SAT_FAR_RECT) as the ground's height anywhere, `campus` in its own window, and as a mesh of all past that. */
export function cityGround(dm: Int16Array, campus: Y) {
  const n = Math.sqrt(dm.length), at = (i: number, j: number) => {
    const edge = Math.min(i, j, n - 1 - i, n - 1 - j) / (n - 1) / RIM;
    return (dm[j * n + i] / 10) * THREE.MathUtils.smoothstep(edge, 0, 1);
  };
  const grid: Y = (x, z) => {
    const u = THREE.MathUtils.clamp(((x - X) / W) * (n - 1), 0, n - 1.001), v = THREE.MathUtils.clamp(((z - Z) / D) * (n - 1), 0, n - 1.001), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j;
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
  const shape = () => {
    const pos = new Float32Array(n * n * 3), index: number[] = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = X + (i / (n - 1)) * W, z = Z + (j / (n - 1)) * D;
        pos.set([x, at(i, j) + LAND - (own(x, z) ? 2 : 0), z], (j * n + i) * 3); // a little under the campus's edge, so no gap shows there
        const mx = x + W / (n - 1) / 2, mz = z + D / (n - 1) / 2;
        if (i < n - 1 && j < n - 1 && !own(mx, mz, 170)) index.push(j * n + i, (j + 1) * n + i, j * n + i + 1, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1);
      }
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)).setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  return { y: ((x, z) => (own(x, z) ? campus(x, z) : grid(x, z))) as Y, shape };
}

let loading: Promise<ReturnType<typeof cityGround>> | undefined;
/** Fetch it, once for all who ask; again after a failure. */
export const loadCityGround = (campus: Y) =>
  (loading ??= fetch("/images/city_land.bin").then(async (r) => {
    if (!r.ok) throw new Error(`city_land.bin: ${r.status}`);
    return cityGround(new Int16Array(await r.arrayBuffer()), campus);
  }).catch((e) => ((loading = undefined), Promise.reject(e))));
