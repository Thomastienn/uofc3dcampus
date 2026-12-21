// Walk view cut-aways: the walked floor's facade in place of its shell, and the nearest door on the route clipped open.
import * as THREE from "three";
import type { NavNode } from "../../../schema/floorplan";
import { SHELL_H, SILL } from "../campus/building";
import type { BuiltFloor, CampusScene } from "../campus/scene";
import { mats } from "../mesh";
import { lampLit, type propMeshes } from "./propMeshes";
import { pairOffset } from "./planProps/props.ts";

const OPEN = [0.46, 2.14, 0.2]; // m: half width, height, half depth of door.glb's opening (915 x 2134 mm leaf), across the wall

/** `shells`: whether the shells layer is on (a shell comes back as the layer has it). */
export function walkClip(renderer: THREE.WebGLRenderer, campus: CampusScene, onKit: ReturnType<typeof propMeshes>["onKit"], shells: () => boolean) {
  const facadeMats = [
    new THREE.MeshLambertMaterial({ color: 0x8f8b84, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), // behind an inner wall drawn on the same line
    new THREE.MeshLambertMaterial({ color: 0x6f93a8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
  ];
  lampLit(facadeMats[0]);
  /** Put a floor's facade, a sill and a glass band on the floor outline (its shell's geometry), in place of the faint shell.
   * `outer`: the stretches of outer wall that have one, as in BuiltFloor.walls, when not all do.
   * `low`: those split by what is under the glass band, a `solid` sill or more `glass`. Returns what puts the shell back. */
  function facadeOf(f: BuiltFloor, outer?: Float32Array, low?: { solid: number[]; glass: number[] }) {
    const shell = f.group.getObjectByName("shell") as THREE.Mesh | undefined;
    if (!shell) return () => {};
    if (!shell.geometry.attributes.normal) shell.geometry.computeVertexNormals(); // floorBatch.ts dropped them
    function upright(walls: ArrayLike<number>) {
      const pos: number[] = [], g = new THREE.BufferGeometry();
      for (let i = 0; i < walls.length; i += 4) {
        const [ax, az, bx, bz] = [walls[i], walls[i + 1], walls[i + 2], walls[i + 3]];
        pos.push(ax, -1, az, bx, -1, bz, bx, 1, bz, ax, -1, az, bx, 1, bz, ax, 1, az);
      }
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      return g;
    }
    const own = outer && upright(outer), solid = low ? upright(low.solid) : own;
    // the geometry spans y -1..1 (the shell's quantized 0..SHELL_H): position and scale place each band
    const bands: [number, number, THREE.BufferGeometry | undefined, number][] = [[0, SILL, solid, 0], [SILL, SHELL_H, own, 1]];
    if (low?.glass.length) bands.push([0, SILL, upright(low.glass), 1]);
    const parts = bands.map(([y0, y1, g, k]) => {
      const m = new THREE.Mesh(g ?? shell.geometry, facadeMats[k]);
      if (!g) m.position.copy(shell.position), m.scale.copy(shell.scale);
      m.name = "facade";
      m.position.y = (y0 + y1) / 2;
      m.scale.y = (y1 - y0) / 2;
      return m;
    });
    f.group.add(...parts);
    shell.visible = false;
    return () => {
      for (const m of parts) m.removeFromParent(); // geometry is the shell's unless it was cut
      for (const [, , g] of bands) g?.dispose();
      shell.visible = shells();
    };
  }
  let walked: { floor: BuiltFloor; off(): void } | null = null;
  function facadeOn(f: BuiltFloor | undefined) {
    if (walked?.floor === f) return;
    walked?.off();
    walked = f?.group.getObjectByName("shell") ? { floor: f, off: facadeOf(f) } : null; // no shell yet: asked again next frame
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
    /** Facade on any floor, for Explore, which may draw two at once. */
    facadeOf,
    /** Open the route's door nearest `at` (the walker's eye); null opens none. */
    door: openDoor,
  };
}
