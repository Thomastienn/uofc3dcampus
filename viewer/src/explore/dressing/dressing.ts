// Halls known from drawings and photos, dressed on their real floors. The plan keeps its say: rooms, stairs, shops, doors and
// the heights of the floors stay where data/ has them. A dressing only says what an edge is made of (glass, an open gallery)
// and draws finishes and furniture on top. The Engineering hall (explore/hall) also changes the plan and has its own path.
import * as THREE from "three";
import type { Point } from "../../../../schema/floorplan";
import type { Built, BuiltFloor } from "../../campus/scene";
import { Parts } from "../hall/parts.ts";
import { shellStart } from "../indoor/walking/partitions.ts";
import type { Ground } from "../stairs/ground.ts";
import { alongPieces, CLEAR, RAIL, type Piece, type Tall } from "../indoor/tallData.ts";
import { childDevelopment } from "./childDevelopment.ts";
import { foodCourt } from "./foodCourt.ts";
import { library } from "./library.ts";
import { taylor } from "./taylor.ts";

export type P = [x: number, z: number];
/** A plan line on some floors that the sources show as something other than a plain wall. `glass`: the dressing draws the outer
 * wall there; `rail`: a gallery's open edge over a tall space, drawn by indoor/tallScene.ts; `open`: no wall at all. */
export interface Edge { floors: string[]; line: P[]; kind: "glass" | "rail" | "open" }
export interface Dressing {
  /** The floors that stand in or look into the hall, and their height above floor 01 (data/layout.json). */
  levels: Record<string, number>;
  edges: Edge[];
  /** Outlines per floor where the plan draws a flat room and the sources show none (stepped seating): no slab, and no way in but by `ground`.
   * They lie inside the slab, clear of its edges. Add a `glass` edge and a space for each. */
  openings?: Record<string, P[][]>;
  /** What is walked on in those outlines, per floor. */
  ground?: Record<string, Ground>;
  /** The building's tall spaces, where the sources know more than data/interiors/tall. */
  spaces?(all: Tall[]): Tall[];
  /** Closed outlines a walker on the floor at `level` cannot enter: columns, and the furniture where it is drawn. */
  obstacles(level: number, furnished?: boolean): P[][];
  /** Whether the dressing draws the plan's column or stair at x, z itself, on the floor at `level`. */
  replaces?(x: number, z: number, level: number): boolean;
  /** Whether it has its own lamps at x, z, so the plain ceiling bars go. */
  lamps?(x: number, z: number, level: number): boolean;
  /** Solid and glass faces, world metres, heights above floor 01. `level`: the floor walked. `holes`: the stairwells open in a floor. `furnished`: with its furniture (not on Very low). */
  draw(solid: Parts, glass: Parts, level: number, holes: (floor: string) => Point[][], furnished: boolean): void;
}

const DRESSINGS: Record<string, Dressing> = { TFDL: library, MSC: foodCourt, TI: taylor, CDC: childDevelopment };

const pieces = (edges: Edge[]): Piece[] => edges.flatMap(({ line }) => line.slice(1).map((b, i): Piece => [...line[i], ...b, 0, 0]));

/** The dressing of floor `f`, or null where the plan stands as it is. `floors`: the building's floors without the walls the
 * edges replace (an outer wall stays in the list, as it still stops the walker, except along an `open` edge). */
export function dress(b: Built, f: BuiltFloor, all: Tall[], d = DRESSINGS[b.id]) {
  const level = d?.levels[f.id];
  if (level == null) return null;
  const on = (id: string, ...kinds: Edge["kind"][]) => pieces(d.edges.filter((e) => e.floors.includes(id) && kinds.includes(e.kind)));
  const floors = b.floors.map((g) => {
    const list = on(g.id, "glass", "rail", "open"), holes = d.openings?.[g.id] ?? [];
    if (!g.walls || !list.length && !holes.length) return g;
    const shell = shellStart(g), gone = alongPieces(g.walls, list), free = alongPieces(g.walls, on(g.id, "open")), keep: number[] = [], outer: number[] = [];
    for (let i = 0; i < shell; i += 4) if (!gone(i)) keep.push(...g.walls.subarray(i, i + 4));
    for (let i = shell; i < g.walls.length; i += 4) if (!free(i)) outer.push(...g.walls.subarray(i, i + 4));
    const rims = holes.flatMap((r) => r.flatMap((p, i) => [...p, ...r[(i + 1) % r.length]]));
    return { ...g, walls: Float32Array.from([...keep, ...outer, ...rims]), shell: keep.length };
  });
  const shown = floors.find((g) => g.id === f.id)!;
  const spaces = (d.spaces?.(all) ?? all).map((s): Tall => ({ ...s, edges: Object.fromEntries(Object.entries(s.edges).map(([id, list]) => {
    const flat = Float32Array.from(list.flatMap((p) => p.slice(0, 4))), rail = alongPieces(flat, on(id, "rail")), clear = alongPieces(flat, on(id, "glass", "open"));
    return [id, list.map((p, i): Piece => [p[0], p[1], p[2], p[3], rail(i * 4) ? RAIL : clear(i * 4) ? CLEAR : p[4], p[5]])];
  })) }));
  return {
    floors, shown, spaces, level,
    ground: d.ground?.[f.id], openings: d.openings?.[f.id],
    obstacles: (furnished: boolean) => d.obstacles(level, furnished),
    /** Whether outer wall `i` of the walked floor is glass the dressing draws. */
    glazed: alongPieces(shown.walls ?? new Float32Array(), on(f.id, "glass")),
    replaces: (x: number, z: number) => !!d.replaces?.(x, z, level),
    lit: (x: number, z: number) => !d.lamps?.(x, z, level),
    build(holes: (floor: string) => Point[][], furnished = true) {
      const solid = new Parts(), glass = new Parts();
      d.draw(solid, glass, level, holes, furnished);
      const meshes = [
        solid.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })),
        glass.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })),
      ];
      for (const m of meshes) m.position.y = -level;
      f.group.add(...meshes);
      return () => {
        for (const m of meshes) {
          m.removeFromParent();
          m.geometry.dispose();
          m.material.dispose();
        }
      };
    },
  };
}
