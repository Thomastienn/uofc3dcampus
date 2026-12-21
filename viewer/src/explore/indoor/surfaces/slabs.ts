// The floor and ceiling of a walked storey, cut to its outline.
import * as THREE from "three";
import type { Point } from "../../../../../schema/floorplan";
import { triangulate } from "../../../geometry.ts";
import type { Cut } from "../../hall/plan.ts";
import type { Fixture } from "../lighting";
import { BAY, finishes, occlusion } from "./finishes.ts";

export const CEILING = 3.2;

/** Shell edges are the closed rings from bakeBuilding, in drawing order.
 * Scanned plans with traced walls have no shell. Use their movement bounds.
 * `holes` (outlines of tall spaces) are cut from `ceiling`, not from the floor. */
export function slabPlan(walls: Float32Array, shell: number, holes: Point[][] = []) {
  const rings: Point[][] = [];
  let x = Infinity, z = Infinity, right = -Infinity, bottom = -Infinity;
  let east = 0, south = 0;
  for (let i = 0; i < walls.length; i += 4) {
    const ax = walls[i], az = walls[i + 1], bx = walls[i + 2], bz = walls[i + 3];
    x = Math.min(x, ax, bx);
    right = Math.max(right, ax, bx);
    z = Math.min(z, az, bz);
    bottom = Math.max(bottom, az, bz);
    // Dominant wall bearing modulo a quarter turn, weighted by length.
    const a = 4 * Math.atan2(bz - az, bx - ax), length = Math.hypot(bx - ax, bz - az);
    east += length * Math.cos(a);
    south += length * Math.sin(a);
    if (i < shell) continue;
    const ring = rings.at(-1);
    if (!ring || ax !== walls[i - 2] || az !== walls[i - 1] || (ring[0][0] === ax && ring[0][1] === az)) rings.push([[ax, az]]);
    else ring.push([ax, az]);
  }
  const surround: Point[] = [];
  if (!rings.length) {
    surround.push([x, z], [right, z], [right, bottom], [x, bottom]);
    rings.push(surround);
  }
  const span = Math.max(right - x, bottom - z);
  const triangles = span > 0 ? triangulate(rings) : [];
  const ceiling = span > 0 && holes.length ? triangulate([...rings, ...holes]) : triangles;
  return { triangles, ceiling, surround, x, z, span, angle: Math.atan2(south, east) / 4 };
}

export function slabs(group: THREE.Group, walls: Float32Array, plan: ReturnType<typeof slabPlan>, lights: Fixture[], cut?: Cut) {
  const { x, z, span, angle } = plan;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  function geometry(triangles: Point[][]) {
    const pos: number[] = [], uv: number[] = [], shade: number[] = [];
    for (const tri of triangles) for (const [px, pz] of tri) {
      const dx = px - x, dz = pz - z;
      pos.push(px, 0, pz);
      uv.push((dx * cos + dz * sin) / BAY, (dz * cos - dx * sin) / BAY);
      shade.push(dx / span, 1 - dz / span);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("uv1", new THREE.Float32BufferAttribute(shade, 2));
    return g;
  }
  const floor = geometry(plan.triangles), roof = plan.ceiling === plan.triangles ? floor : geometry(plan.ceiling);
  const aoMap = occlusion(walls, x, z, span, lights);
  // The hall's drawing replaces the floor under the court and the ceiling over the open hall (clip boxes, as walkClip's doorway).
  function slab(g: THREE.BufferGeometry, y: number, map: THREE.Texture, aoMapIntensity: number, away?: THREE.Plane[]) {
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, aoMap, aoMapIntensity, side: THREE.DoubleSide,
      clippingPlanes: away ?? null, clipIntersection: true }));
    mesh.position.y = y;
    group.add(mesh);
  }
  slab(floor, 0.015, finishes().floor, 1, cut?.floor);
  slab(roof, CEILING, finishes().ceiling, 0.58, cut?.ceiling);
}
