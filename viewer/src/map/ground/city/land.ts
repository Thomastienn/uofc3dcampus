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

const own = (x: number, z: number) => x > OWN[0] && z > OWN[1] && x < OWN[2] && z < OWN[3];
/** Along the window's edge the land has a point every `step` m at the campus's own height, and a skirt under the campus (m). */
const EDGE = { step: 8, in: 3, down: 8 };
/** Grid lines over from..to, with lines on the window's two edges and none too near them. */
function lines(from: number, to: number, n: number, a: number, b: number) {
  const even = Array.from({ length: n }, (_, i) => from + (i / (n - 1)) * (to - from));
  return [...even.filter((v) => Math.min(Math.abs(v - a), Math.abs(v - b)) > 30), a, b].sort((p, q) => p - q);
}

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
  const [x0, z0, x1, z1] = OWN, xs = lines(X, X + W, n, x0, x1), zs = lines(Z, Z + D, n, z0, z1);
  /** How far v is past a..b, 0 to 1 at the next line out. */
  const past = (v: number, a: number, b: number, l: number[]) => (v < a ? (a - v) / (a - l[l.indexOf(a) - 1]) : v > b ? (v - b) / (l[l.indexOf(b) + 1] - b) : 0);
  // from the campus's height at its edge to the grid's at the next line, as the mesh runs
  const y: Y = (x, z) => {
    if (own(x, z)) return campus(x, z);
    const s = Math.max(past(x, x0, x1, xs), past(z, z0, z1, zs)), ex = THREE.MathUtils.clamp(x, x0, x1), ez = THREE.MathUtils.clamp(z, z0, z1);
    return s >= 1 ? grid(x, z) : grid(x, z) + (campus(ex, ez) - grid(ex, ez)) * (1 - s);
  };
  const shape = () => {
    const pos: number[] = [], nor: number[] = [], index: number[] = [], w = xs.length, e = W / (n - 1) / 2, up = new THREE.Vector3();
    const point = (x: number, h: number, z: number) => {
      nor.push(...up.set(grid(x - e, z) - grid(x + e, z), 2 * e, grid(x, z - e) - grid(x, z + e)).normalize().toArray());
      return pos.push(x, h + LAND, z) / 3 - 1;
    };
    const face = (a: number, b: number, c: number) => {
      const [ax, az, bx, bz, cx, cz] = [a, b, c].flatMap((v) => [pos[v * 3], pos[v * 3 + 2]]);
      index.push(a, ...((bz - az) * (cx - ax) > (bx - ax) * (cz - az) ? [b, c] : [c, b])); // facing up
    };
    const quad = (a: number, b: number, c: number, d: number) => (face(a, b, c), face(b, d, c));
    zs.forEach((z) => xs.forEach((x) => point(x, y(x, z), z)));
    /** A cell beside the window: from its outer side (two points of the grid) to the edge, in steps, and the skirt (ix, iz point inwards). */
    const strip = (a: number, b: number, ax: number, az: number, bx: number, bz: number, ix: number, iz: number) => {
      const k = Math.ceil((Math.abs(bx - ax) + Math.abs(bz - az)) / EDGE.step), mix = THREE.MathUtils.lerp;
      let last: number[] | undefined;
      for (let i = 0; i <= k; i++) {
        const s = i / k, x = mix(ax, bx, s), z = mix(az, bz, s), h = campus(x, z);
        const row = [point(mix(pos[a * 3], pos[b * 3], s), mix(pos[a * 3 + 1], pos[b * 3 + 1], s) - LAND, mix(pos[a * 3 + 2], pos[b * 3 + 2], s)), point(x, h, z), point(x + ix * EDGE.in, h - EDGE.down, z + iz * EDGE.in)];
        if (last) quad(last[0], row[0], last[1], row[1]), quad(last[1], row[1], last[2], row[2]);
        last = row;
      }
    };
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) {
      const [xa, xb, za, zb] = [xs[i], xs[i + 1], zs[j], zs[j + 1]], a = j * w + i, inX = xa >= x0 && xb <= x1, inZ = za >= z0 && zb <= z1;
      if (inX && inZ) continue;
      if (inZ && xb === x0) strip(a, a + w, x0, za, x0, zb, 1, 0);
      else if (inZ && xa === x1) strip(a + 1, a + w + 1, x1, za, x1, zb, -1, 0);
      else if (inX && zb === z0) strip(a, a + 1, xa, z0, xb, z0, 0, 1);
      else if (inX && za === z1) strip(a + w, a + w + 1, xa, z1, xb, z1, 0, -1);
      else quad(a, a + 1, a + w, a + w + 1);
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)).setIndex(index);
  };
  return { y, shape };
}

/** 1 while that land is drawn, else 0: what stands on it is at the flat land's height then (life/light/cityLights.ts). */
export const hills = { value: 0 };

let loading: Promise<ReturnType<typeof cityGround>> | undefined;
/** Fetch it, once for all who ask; again after a failure. */
export const loadCityGround = (campus: Y) =>
  (loading ??= fetch("/images/city_land.bin").then(async (r) => {
    if (!r.ok) throw new Error(`city_land.bin: ${r.status}`);
    return cityGround(new Int16Array(await r.arrayBuffer()), campus);
  }).catch((e) => ((loading = undefined), Promise.reject(e))));
