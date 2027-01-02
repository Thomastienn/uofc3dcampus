// The sites closed for construction on the map (kit.ts), all but their pieces, which stand in the street furniture's batch (map/ground/dressing.ts):
// the fence round each, and bare earth over one the baked ground (data/worksites_manual.json) does not know.
import * as THREE from "three";
import { Batch, triangulate } from "../../geometry.ts";
import type { Stage } from "../../stage.ts";
import { fence } from "../ground/barriers/lines.ts";
import { MAP_KINDS } from "../ground/osmGround.ts";
import type { Terrain } from "../ground/terrain.ts";
import type { Site } from "./kit.ts";

/** m over the terrain: it covers the kerbs, islands and paint of a car park under it. */
export const EARTH = 0.17;
const CELL = 4; // m: the earth follows the ground in squares of this
const FENCE = { h: 1.8, color: 0x9aa0a6 };

/** A hut that stands across the line of Lot 13's fence (details/seen/quad.ts): the fence ends at its walls. */
const HUT = { at: [-222, -180] as [number, number], r: 3.2 };

/** The part of a ring in the square of CELL m from x, z on. */
export function clip(ring: number[][], x: number, z: number): [number, number][] {
  let out = ring.slice(0, -1);
  for (const [k, at, sign] of [[0, x, 1], [0, x + CELL, -1], [1, z, 1], [1, z + CELL, -1]]) {
    const all = out;
    out = all.flatMap((p, i) => {
      const q = all[(i + 1) % all.length], a = (p[k] - at) * sign, b = (q[k] - at) * sign, t = a / (a - b);
      return [...(a >= 0 ? [p] : []), ...(a < 0 !== b < 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [])];
    });
  }
  return out as [number, number][];
}

export function siteGround(st: Pick<Stage, "y">, sites: Site[], look: THREE.Material): THREE.Mesh {
  const b = new Batch({ mpp: 1, origin: [0, 0] }), [r, g, bl] = new THREE.Color(MAP_KINDS.site.color).toArray();
  for (const { ring, known, gate } of sites) {
    fence(b, ring, FENCE.h, FENCE.color, { y: st.y } as Terrain, [], [gate, HUT]);
    if (known) continue;
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
    for (let x = Math.floor(Math.min(...xs) / CELL) * CELL; x < Math.max(...xs); x += CELL) for (let z = Math.floor(Math.min(...zs) / CELL) * CELL; z < Math.max(...zs); z += CELL) {
      const part = clip(ring, x, z);
      if (part.length > 2) for (const t of triangulate([part])) for (const [px, pz] of t) b.fillPos.push(px, st.y(px, pz) + EARTH, pz), b.fillCol.push(r, g, bl);
    }
  }
  const geo = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(b.fillPos, 3)).setAttribute("color", new THREE.Float32BufferAttribute(b.fillCol, 3));
  return Object.assign(new THREE.Mesh(geo, look), { name: "works", receiveShadow: true, castShadow: true });
}
