// What an area closed for construction takes off the map: what stood on it, and the roads through it.
import { inside } from "../../geometry.ts";
import type { Area } from "../places/closedAreas.ts";
import { enters } from "./list.ts";

type Rings = Pick<Area, "ring">[];

/** Of a flat list, `each` numbers a thing, what belongs to things outside the areas. at: where the things stand, flat [x, z, turn]. */
export const left = (list: number[], areas: Rings, each = 3, at = list): number[] => list.filter((_, i) => {
  const n = 3 * Math.floor(i / each);
  return !areas.some((a) => inside([at[n], at[n + 1]], a.ring));
});

/** The lines (pts: flat x, z) cut to what runs outside the areas, a stretch between two points at a time. */
export const around = <T extends { pts: number[] }>(lines: T[], areas: Rings): T[] => lines.flatMap((l) => {
  const runs: number[][] = [[]];
  for (let i = 0; i + 3 < l.pts.length; i += 2) {
    const p = l.pts.slice(i, i + 2), q = l.pts.slice(i + 2, i + 4), run = runs.at(-1)!;
    if (areas.some((a) => enters(p, q, a.ring))) runs.push([]);
    else run.push(...(run.length ? q : [...p, ...q]));
  }
  return runs.filter((r) => r.length).map((pts) => ({ ...l, pts }));
});

/** The lines that keep off the areas all the way: a bus does not run half its route. */
export const keepOff = <T extends { pts: number[] }>(lines: T[], areas: Rings): T[] => lines.filter((l) => around([l], areas)[0]?.pts.length === l.pts.length);
