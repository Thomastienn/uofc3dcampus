// Finishes for a single walked floor. The wall and room locations come from
// the plan. Materials, ceiling grid and sign design are illustrative.
import * as THREE from "three";
import type { NavGraph } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import type { Cut } from "../../hall/plan.ts";
import type { Fixture } from "../lighting";
import { opened } from "../links.ts";
import { shellStart, type Opening } from "../partitions.ts";
import type { tallScene } from "../tallScene.ts";
import { signs, type SignInfo } from "../signs/signs.ts";
import { finishes } from "./finishes.ts";
import { hardware } from "./hardware.ts";
import { paneling } from "./panels.ts";
import { slabPlan, slabs } from "./slabs.ts";

export type Tall = Pick<NonNullable<ReturnType<typeof tallScene>>, "holes" | "open">;

/** Attach a temporary interior. With no traced geometry leave the scanned plan alone.
 * `gaps`: the openings of links to other buildings, left out of the walls. `info`: what the signs say beyond the graph; none without it. */
export function decorate(f: BuiltFloor, graph: NavGraph, lights: Fixture[] = [], cut?: Cut, whole?: Tall, gaps: Opening[] = [], info?: SignInfo) {
  const group = new THREE.Group(), hidden: THREE.Object3D[] = [];
  if (!f.walls?.length) return { dispose() {} };
  const plan = slabPlan(f.walls, shellStart(f), whole?.holes);
  if (!plan.triangles.length) return { dispose() {} };
  const { walls, shell, from } = opened(f.walls, shellStart(f), gaps);
  const tall = whole && { ...whole, open: (i: number) => whole.open(from[i / 4]) };
  const wall = f.group.getObjectByName("wall") as THREE.Mesh | undefined;
  slabs(group, walls, plan, lights, cut);
  paneling(group, walls, shell, f, graph, plan.surround, gaps, wall, cut, tall);
  hardware(group, f, graph, walls, shell, lights, gaps, cut, tall);
  const boards = info && signs(f, graph, info, whole?.holes, cut);
  if (boards) group.add(boards);
  for (const o of f.group.children) {
    const raster = o instanceof THREE.Mesh && o.geometry instanceof THREE.PlaneGeometry && o.position.y === 0.05;
    if (o.visible && (o === wall || raster)) {
      hidden.push(o);
      o.visible = false;
    }
  }
  f.group.add(group);
  const common = new Set<THREE.Texture>(Object.values(finishes()));
  return {
    dispose() {
      group.removeFromParent();
      for (const o of hidden) o.visible = true;
      const shared = new Set<THREE.BufferGeometry | THREE.Texture | THREE.Material>();
      for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]) {
        if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
        shared.add(mesh.geometry);
        if (mesh.material.map && !common.has(mesh.material.map)) shared.add(mesh.material.map);
        if (mesh.material.aoMap) shared.add(mesh.material.aoMap);
        shared.add(mesh.material);
      }
      for (const asset of shared) asset.dispose();
    },
  };
}
