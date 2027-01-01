// Finishes for a single walked floor. The wall and room locations come from
// the plan. Materials, ceiling grid and sign design are illustrative.
import * as THREE from "three";
import type { NavGraph, Point } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import { triangulate } from "../../../geometry.ts";
import type { Cut } from "../../hall/plan.ts";
import type { Steps } from "../../../paced.ts";
import type { Fixture } from "../lighting";
import { passages } from "../../links/passage.ts";
import { opened, reveals, runs, shellStart, tidy, type Opening } from "../walking/partitions.ts";
import type { TallScene } from "../tallScene.ts";
import { signs, type SignInfo } from "../signs/signs.ts";
import { clearOf, doorSets } from "./doorSets.ts";
import { faces, without } from "./faces.ts";
import { finishes, readyFinishes } from "./textures/finishes.ts";
import { hardware } from "./hardware.ts";
import { look } from "./palette.ts";
import { paneling } from "./panels.ts";
import { seenWindows, type Style } from "./looks.ts";
import { isWhite } from "./textures/white.ts";
import { grown, slabPlan, slabs, UNDER, type Gone } from "./slabs.ts";

/** `solid`: outer walls to draw whole, with no windows. `past`: where a scan's walls and bounds stand in the next building, [ax, az, bx, bz] each. */
export type Tall = Pick<TallScene, "holes" | "open"> & { solid?: [Point, Point][]; past?: number[] };

const quads = (flat: number[]) => Array.from({ length: flat.length / 4 }, (_, i) => flat.slice(4 * i, 4 * i + 4));

/** Attach a temporary interior, all of it in the last step. With no traced geometry leave the scanned plan alone.
 * `gaps`: the openings of links to other buildings, left out of the walls. `info`: what the signs say beyond the graph; none without it. `gone`: what the stairs and the ways to them take out of the floor and the ceiling, `outer`: and out of the outer walls alone. */
export function* decorate(f: BuiltFloor, graph: NavGraph, lights: Fixture[] = [], cut?: Cut, whole?: Tall, gaps: Opening[] = [], info?: SignInfo, gone?: Gone, outer?: Opening[], style: Style = { finish: "painted", rooms: {} }): Steps<{ clear: number[][]; dispose(): void }> {
  const group = new THREE.Group(), hidden: THREE.Object3D[] = [];
  if (!f.walls?.length) return { clear: [], dispose() {} };
  const plan = slabPlan(f.walls, shellStart(f), whole?.holes);
  if (!plan.triangles.length) return { clear: [], dispose() {} };
  const more = passages(f).flatMap((ring) => triangulate([grown(ring, UNDER)])); // the ways to the next buildings: past the outline
  plan.triangles = [...plan.triangles, ...more];
  plan.ceiling = [...plan.ceiling, ...more];
  yield;
  const plain = opened(f.walls, shellStart(f), gaps, outer), { from } = plain;
  const past = quads(whole?.past ?? []), walls = past.length ? tidy(without(plain.walls, past)).walls : plain.walls;
  const shell = past.length ? walls.length : plain.shell; // a scan has no outer walls
  const tall = whole && { ...whole, open: (i: number) => whole.open(from[i / 4]) };
  const wall = f.group.getObjectByName("wall") as THREE.Mesh | undefined;
  const { family, glazing } = look(f.id.split("/")[0]), glassy = family === "glass";
  const drawn = seenWindows(style.rooms, yield* faces(f, walls, shell, glazing, glassy, tall?.open));
  // a shut link has its own frame, and a hall its own doors
  const doors = doorSets(f, graph, drawn, (x, z) => !!cut?.inside(x, z) || gaps.some((g) => g.framed && Math.hypot(g.x - x, g.z - z) < 1.2));
  const all = clearOf(drawn, doors);
  if (style.finish !== "plain") yield* readyFinishes(f.id.split("/")[0]);
  const light = yield* slabs(group, f, all, walls, plan, lights, whole?.holes ?? [], style, cut, gone);
  // In basements the glazed band over walkClip's sill gets a solid lining.
  const lining = f.y < 0 ? Array.from(walls.subarray(shell)).filter((_, k) => !tall?.open(shell + (k & ~3))) : [];
  const surround = quads([...tidy(plan.surround.flatMap(([x, z], i) => {
    const [bx, bz] = plan.surround[(i + 1) % plan.surround.length], dx = bx - x, dz = bz - z;
    const left = runs(gaps, x, z, dx, dz).flatMap(([a, b]) => [x + a * dx, z + a * dz, x + b * dx, z + b * dz]);
    return without(Float32Array.from(left), past);
  })).walls]).map(([ax, az, bx, bz]): [Point, Point] => [[ax, az], [bx, bz]]);
  yield* paneling(group, f, all, glazing, doors, lining, [...surround, ...whole?.solid ?? [], ...reveals(walls, gaps) as [Point, Point][]], style, light, [plan.x + plan.span / 2, plan.z + plan.span / 2], wall, cut?.wallTop ?? gone?.wallTop);
  yield;
  hardware(group, f, walls, shell, lights, all, doors, style, cut, tall);
  const boards = info && (yield* signs(f, graph, info, all, [...whole?.holes ?? [], ...gone?.ceiling ?? []], cut));
  if (boards) group.add(boards);
  for (const o of f.group.children) {
    const raster = o instanceof THREE.Mesh && o.geometry instanceof THREE.PlaneGeometry && o.position.y === 0.05;
    if (o.visible && (o === wall || raster)) {
      hidden.push(o);
      o.visible = false;
    }
  }
  f.group.add(group);
  const common = new Set<THREE.Texture>(style.finish === "plain" ? [] : Object.values(finishes(f.id.split("/")[0])));
  /** The outer wall behind windows that go down to the floor, [ax, az, bx, bz] each. */
  const clear = all.flatMap(({ x, z, ux, uz, nx, nz, panes }) => panes.filter((p) => p.full)
    .map(({ from, to, deep }) => [x + ux * from - nx * deep, z + uz * from - nz * deep, x + ux * to - nx * deep, z + uz * to - nz * deep]));
  return {
    clear,
    dispose() {
      group.removeFromParent();
      for (const o of hidden) o.visible = true;
      const shared = new Set<THREE.BufferGeometry | THREE.Texture | THREE.Material>();
      for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]) {
        if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
        shared.add(mesh.geometry);
        if (mesh.material.map && !common.has(mesh.material.map) && !isWhite(mesh.material.map)) shared.add(mesh.material.map);
        if (mesh.material.aoMap) shared.add(mesh.material.aoMap);
        shared.add(mesh.material);
      }
      for (const asset of shared) asset.dispose();
    },
  };
}
