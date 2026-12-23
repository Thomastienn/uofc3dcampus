// The doors drawn on a walked storey, measured against the wall they stand in, so frame, head and the wall above read as one door.
import type { NavGraph } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import { nearby } from "../nearby.ts";
import type { Face } from "./faces.ts";

/** `sides`: the two wall faces beside the door, metres off its middle along (sin rot, cos rot), low then high. */
export interface DoorSet { x: number; z: number; rot: number; w?: number; width: number; sides: { off: number; face?: Face }[] }

const THICK = 0.6, HALF = 0.07; // m: the thickest wall looked for, and half the wall where the plan has no face beside the door

/** `skip`: a door something else draws. */
export function doorSets(f: BuiltFloor, graph: NavGraph, all: Face[], skip: (x: number, z: number) => boolean): DoorSet[] {
  const by = nearby(all.length, (i) => { const f = all[i]; return [f.x, f.z, f.x + f.ux * f.length, f.z + f.uz * f.length]; });
  return graph.nodes.flatMap((n) => {
    if (n.floorId !== f.id || n.kind !== "door" || n.rot == null || skip(...n.point)) return [];
    const [x, z] = n.point, rot = n.rot, width = n.w ?? 1, ux = Math.cos(rot), uz = -Math.sin(rot);
    let low = { off: -HALF, face: undefined as Face | undefined, far: Infinity }, high = { ...low, off: HALF };
    for (const i of by(x, z, x, z, width / 2 + 1)) { // the 30 cm past the opening's edge and THICK, with room to spare
      const face = all[i];
      if (Math.abs(face.ux * ux + face.uz * uz) < 0.98) continue;
      const a = (face.x - x) * ux + (face.z - z) * uz, b = a + face.length * (face.ux * ux + face.uz * uz);
      const off = (face.x - x) * -uz + (face.z - z) * ux;
      const far = Math.max(Math.min(a, b) - width / 2, -width / 2 - Math.max(a, b)); // past the opening's edge
      if (Math.abs(off) > THICK || far > 0.3 || !face.nx && !face.nz) continue;
      const up = face.nx * -uz + face.nz * ux > 0, best = up ? high : low; // the face that looks that way
      if (Math.max(0, far) + Math.abs(off) < best.far) Object.assign(best, { off, face, far: Math.max(0, far) + Math.abs(off) });
    }
    if (high.off - low.off < 0.04) low = { ...low, off: high.off - 0.1 };
    return [{ x, z, rot, w: n.w, width, sides: [low, high] }];
  });
}
