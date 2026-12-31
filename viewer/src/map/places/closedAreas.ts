// The areas the university's map lists as closed for construction (map/works/list.ts): hatched red on the map, a tap on one opens
// its card. Routes go round them (NavEdge.closed, route/nav.ts). They are here only while the source lists them.
import * as THREE from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { inside } from "../../geometry.ts";
import { along } from "../../osm/elements.ts";
import type { Stage } from "../../stage";
import { ui, type PoiRef } from "../../ui/store.ts";
import type { Amenities } from "./amenities.ts";

export type Area = NonNullable<Amenities["closed"]>[number];

let areas: Area[] = [];
/** The closed area a spot (world metres) is in, once the file is in. */
export const closedAt = (x: number, z: number) => areas.find(({ ring }) => inside([x, z], ring));

/** One area of each the university lists: of one given by its fenced pieces, the first. */
export const whole = (list: Area[]) => list.filter((a, i) => !a.listed || list.findIndex((b) => b.note === a.note && `${b.listed}` === `${a.listed}`) === i);

/** The areas closed now, each once, for a list of them. */
export const closedPlaces = () => whole(areas).map(closedRef);

/** An area as a map place, named by the source's own note, at the middle of its outline's box. */
export function closedRef({ note, ring }: Area): PoiRef {
  const mid = (k: 0 | 1) => (Math.min(...ring.map((p) => p[k])) + Math.max(...ring.map((p) => p[k]))) / 2;
  return { kind: "closed", name: note, sub: "Closed for construction", x: mid(0), z: mid(1), path: ring, credit: "Construction areas" };
}

/** Diagonal lines `gap` m apart across a closed ring, each [x1, z1, x2, z2]. */
export function hatch(ring: Area["ring"], gap: number): number[][] {
  const c = ring.map(([x, z]) => x + z), out: number[][] = [];
  for (let at = Math.ceil(Math.min(...c) / gap) * gap; at < Math.max(...c); at += gap) {
    const cuts = ring.slice(1).flatMap(([x, z], i) => {
      const a = c[i] - at, b = c[i + 1] - at, t = a / (a - b);
      return a < 0 === b < 0 ? [] : [[ring[i][0] + (x - ring[i][0]) * t, ring[i][1] + (z - ring[i][1]) * t]];
    }).sort((p, q) => p[0] - q[0]);
    for (let k = 1; k < cuts.length; k += 2) out.push([...cuts[k - 1], ...cuts[k]]);
  }
  return out;
}

/** The lines follow the ground at this step (m), this far over it; the hatch's lines are GAP m apart. */
const STEP = 8, LIFT = 0.6, GAP = 14;

export function closedAreas(st: Stage) {
  const material = (linewidth: number, opacity: number) => new LineMaterial({ color: 0xc81e1e, linewidth, opacity, transparent: true, depthWrite: false, toneMapped: false });
  const edge = material(3, 1), fill = material(2, 0.65), group = new THREE.Group();
  st.scene.add(group);
  const draw = (lines: number[][], m: LineMaterial) => {
    const at = lines.flatMap((l) => along(l, STEP).map(([x, z]) => [x, st.y(x, z) + LIFT, z]).flatMap((p, i, all) => (i ? [...all[i - 1], ...p] : [])));
    group.add(new LineSegments2(new LineSegmentsGeometry().setPositions(at), m));
  };
  // a map mark: not at eye level, nor on the map as a past year
  const shown = () => {
    const { explore, walk, year } = ui.get();
    return !explore && walk?.view !== "walk" && year === null;
  };
  ui.subscribe(() => {
    if (shown() !== group.visible) (group.visible = shown()), st.redraw();
  });
  return {
    /** Whether the map shows them now: their tags (campus/tags.ts) come and go with the hatching. */
    shown,
    set(list: Area[]) {
      areas = list;
      group.clear();
      for (const { ring } of list) draw([ring.flat()], edge), draw(hatch(ring, GAP), fill);
      st.redraw();
    },
    /** The area drawn at a spot of the ground. */
    at: (p: THREE.Vector3 | null): PoiRef | undefined => {
      const a = p && group.visible && closedAt(p.x, p.z);
      return a ? closedRef(a) : undefined;
    },
  };
}
