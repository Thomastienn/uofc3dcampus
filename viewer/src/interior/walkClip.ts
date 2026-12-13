// Walk view cut-aways: the walked floor's facade in place of its shell, and the nearest door on the route clipped open.
import * as THREE from "three";
import type { NavNode } from "../../../schema/floorplan";
import { SHELL_H } from "../campus/building";
import type { BuiltFloor, CampusScene } from "../campus/scene";
import { mats } from "../mesh";
import { lampLit, type propMeshes } from "./propMeshes";
import { pairOffset } from "./props.ts";

const SILL = 1; // m, solid wall under the windows
const OPEN = [0.46, 2.14, 0.2]; // m: half width, height, half depth of door.glb's opening (915 x 2134 mm leaf), across the wall

/** `shells`: whether the shells layer is on (a shell comes back as the layer has it). */
export function walkClip(renderer: THREE.WebGLRenderer, campus: CampusScene, onKit: ReturnType<typeof propMeshes>["onKit"], shells: () => boolean) {
  const facadeMats = [
    new THREE.MeshLambertMaterial({ color: 0x8f8b84, side: THREE.DoubleSide }),
    new THREE.MeshLambertMaterial({ color: 0x6f93a8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }),
  ];
  lampLit(facadeMats[0]);
  /** Facade of the floor being walked: a sill and a glass band on the floor outline (its shell's geometry), in place of the faint shell. */
  let facade: { floor: BuiltFloor; shell: THREE.Object3D; parts: THREE.Mesh[]; own?: THREE.BufferGeometry } | null = null;
  /** `skip(i)`: shell wall i has no facade (a void edge). */
  function facadeOn(f: BuiltFloor | undefined, skip?: (i: number) => boolean) {
    if (facade?.floor === f) return;
    if (facade) {
      for (const m of facade.parts) m.removeFromParent(); // geometry is the shell's unless it was cut
      facade.own?.dispose();
      facade.shell.visible = shells();
      facade = null;
    }
    const shell = f?.group.getObjectByName("shell") as THREE.Mesh | undefined;
    if (!f || !shell) return;
    if (!shell.geometry.attributes.normal) shell.geometry.computeVertexNormals(); // floorBatch.ts dropped them
    // six vertices per shell wall, in the order of the floor's walls
    let own: THREE.BufferGeometry | undefined;
    if (skip) {
      const src = shell.geometry.attributes.position.array as Int16Array, keep: Int16Array[] = [];
      for (let i = 0; i < src.length; i += 18) if (!skip(i / 18)) keep.push(src.subarray(i, i + 18));
      own = new THREE.BufferGeometry();
      own.setAttribute("position", new THREE.BufferAttribute(Int16Array.from(keep.flatMap((q) => [...q])), 3, true));
      own.computeVertexNormals();
    }
    // shell geometry spans y -1..1 (quantized 0..SHELL_H): position and scale place each band
    const parts = [[0, SILL], [SILL, SHELL_H]].map(([y0, y1], k) => {
      const m = new THREE.Mesh(own ?? shell.geometry, facadeMats[k]);
      m.position.set(shell.position.x, (y0 + y1) / 2, shell.position.z);
      m.scale.set(shell.scale.x, (y1 - y0) / 2, shell.scale.z);
      return m;
    });
    f.group.add(...parts);
    shell.visible = false;
    facade = { floor: f, shell, parts, own };
  }

  /** Clipping box (outward normals) around the walked route's nearest door, cutting its leaf and the room wall in it so the door reads open. */
  const doorway = Array.from({ length: 6 }, () => new THREE.Plane());
  renderer.localClippingEnabled = true;
  Object.assign(mats.wall, { clippingPlanes: doorway, clipIntersection: true });
  onKit((k) => { for (const [, m] of k.door) Object.assign(m, { clippingPlanes: doorway, clipIntersection: true }); });
  function openDoor(nodes: NavNode[], at: THREE.Vector3 | null) {
    doorway[0].set(new THREE.Vector3(0, 1, 0), 1e9); // whole scene on the kept side: nothing clipped
    const dist = (n: NavNode) => at!.distanceTo(new THREE.Vector3(n.point[0], campus.nodeY(n), n.point[1]));
    const door = at && nodes.filter((n) => n.kind === "door").sort((a, b) => dist(a) - dist(b))[0];
    if (!door) return;
    // doors drawn in the plan have a rot; guessed ones face along the route through them
    const k = nodes.indexOf(door), [p, q] = [nodes[k - 1] ?? door, nodes[k + 1] ?? door];
    const c = new THREE.Vector3(door.point[0], campus.nodeY(door), door.point[1]), r = door.rot ?? Math.atan2(q.point[0] - p.point[0], q.point[1] - p.point[1]);
    const ax = new THREE.Vector3(Math.cos(r), 0, -Math.sin(r)), az = new THREE.Vector3(Math.sin(r), 0, Math.cos(r)), up = new THREE.Vector3(0, 1, 0);
    const hw = OPEN[0] + pairOffset(door.w); // a door pair: both leaves
    ([[ax, hw], [ax.clone().negate(), hw], [up, OPEN[1]], [up.clone().negate(), 0.05], [az, OPEN[2]], [az.clone().negate(), OPEN[2]]] as const)
      .forEach(([n, d], i) => doorway[i].setFromNormalAndCoplanarPoint(n, c.clone().addScaledVector(n, d)));
  }
  // fresh Planes clip x < 0: start with nothing clipped until a walk places the doorway
  openDoor([], null);

  return {
    /** Facade on the floor walked in walk view; undefined puts its shell back. */
    facade: facadeOn,
    /** Open the route's door nearest `at` (the walker's eye); null opens none. */
    door: openDoor,
  };
}
