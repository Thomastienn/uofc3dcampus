// Room numbers at the doors: a board over each and a blade out into the corridor.
import * as THREE from "three";
import type { NavGraph, SignProp } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import { signBoards } from "../../../interior/placeSigns.ts";
import type { Cut } from "../../hall/plan.ts";
import type { Bar } from "./hardware.ts";

/** Only sign documented room-to-hall doors. Each board faces the hall, using
 * the same outward normal that places the corresponding door model. */
export function doorSigns(f: BuiltFloor, graph: NavGraph, cut?: Cut) {
  const rooms = new Map(f.rooms.map(([label, , , id]) => [id, label]));
  const doors = new Map(graph.nodes.filter((n) => n.floorId === f.id && n.kind === "door").map((n) => [n.id, n]));
  const signs: SignProp[] = [];
  for (const edge of graph.edges) {
    if (edge.room) continue;
    const text = rooms.get(edge.from) ?? rooms.get(edge.to), door = doors.get(edge.to) ?? doors.get(edge.from);
    if (!text || door?.rot == null || cut?.inside(...door.point)) continue;
    const { point: [x, z], rot } = door;
    signs.push({ kind: "sign", text, place: "room", x: x + Math.sin(rot) * 0.122, z: z + Math.cos(rot) * 0.122,
      rot, y: 2.2, w: Math.min(0.94, 0.28 + text.length * 0.15), c: "#253b4a" });
    doors.delete(door.id);
  }
  return signs;
}

/** The boards and blades of doorSigns, with their red backing from `bar`. */
export function roomSigns(group: THREE.Group, f: BuiltFloor, graph: NavGraph, bar: Bar, cut?: Cut) {
  const signs = doorSigns(f, graph, cut);
  if (signs.length) {
    const boards = signBoards(signs);
    boards.place(() => 0);
    // Keep the room numbers below the existing fascias of named places.
    boards.mesh.scale.y = 0.8;
    boards.mesh.position.y = 2.2 * 0.2;
    group.add(boards.mesh);

    // The same label atlas on both sides of a perpendicular blade lets a
    // walker read numbers down the hall, without turning to face every door.
    const faces = [boards.mesh.geometry.clone(), boards.mesh.geometry.clone()];
    signs.forEach(({ x, z, rot }, i) => {
      const ux = Math.cos(rot), uz = -Math.sin(rot);
      const cx = x - ux * 0.494 - uz * 0.243, cz = z - uz * 0.494 + ux * 0.243;
      bar(cx, 2.35, cz, 0.045, 0.3, 0.54, rot, 0xb82a38);
      for (let j = 0; j < 2; j++) {
        const side = 2 * j - 1, pos = faces[j].getAttribute("position");
        for (let corner = 0; corner < 4; corner++) {
          const a = 0.024 * side, b = (corner === 1 || corner === 2 ? -0.265 : 0.265) * side;
          pos.setXYZ(4 * i + corner, cx + a * ux - b * uz, corner < 2 ? 2.23 : 2.47, cz + a * uz + b * ux);
        }
      }
    });
    for (const face of faces) group.add(new THREE.Mesh(face, boards.mesh.material));
  }
}
