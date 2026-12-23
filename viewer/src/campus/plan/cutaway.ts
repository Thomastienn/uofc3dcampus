// A floor's plan as the opened building shows it: the floors by kind, and the solid tops of walls cut at WALL_H.
// Solid shapes, not a picture: every open floor has the same look, sharp at any zoom. Pure, run offline by bake.ts.
import { differenceD, EndType, FillRule, inflatePathsD, intersectD, JoinType, unionD, type PathsD } from "clipper2-ts";
import type { Color, Floor, PathPrimitive, Point } from "../../../../schema/floorplan";
import { kindOf } from "../../explore/indoor/surfaces/faces.ts";
import { accent, mix } from "../../explore/indoor/surfaces/palette.ts";
import { Batch, inside, rings, toWorld, type Xform } from "../../geometry.ts";
import { FILL, WALL } from "./key.ts";

const rgb = (hex: string): Color => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Color;
const is = (c: Color | null, rgb: string) => !!c && c.map((v) => Math.round(v * 255)).join() === rgb;
/** The university's plans: one fill for each kind of space, the same on all floors, on a grey plate that shows through as the walls. */
const PLATE = "178,178,178", EDGE = "110,110,110", TREAD = "255,103,31";
const SPACES = Object.entries({ room: "245,245,245", corridor: "255,252,240", stair: "255,163,0", elevator: "214,0,28", washroom: "65,143,222" });
const HALL = rgb("#f4e9cd"), CUT = rgb("#4a5763"), OUTER = rgb("#26323c"), LINE = rgb("#a9a294");
/** m from the nearest space or edge that still is wall; plate farther in is a part of the building the plan leaves unnamed. */
const THICK = 0.6;
/** m the outer wall's darker edge is wide. */
const RIM = 0.25;

/** What a cut floor is drawn of; `room`, `hall` and `wet` are floors with a pattern of their own (floorLook.ts). */
export interface Cutaway { fill: Batch; room: Batch; hall: Batch; wet: Batch; top: Batch; rim: Batch }

const paths = (rs: Point[][]): PathsD => rs.map((r) => r.map(([x, y]) => ({ x, y })));
const points = (ps: PathsD): Point[][] => ps.map((p) => [...p, p[0]].map(({ x, y }): Point => [x, y]));

/** `building`: its code, for the accent of its carpets (Explore's, paler). Null for a page without a floor plate (a scan). */
export function cutaway(floor: Pick<Floor, "primitives">, x: Xform, height: number, building: string): Cutaway | null {
  const m = 1 / x.mpp, all = floor.primitives.filter((p) => p.kind === "path"), plates = all.filter((p) => is(p.fill, PLATE));
  if (!plates.length) return null;
  const c: Cutaway = { fill: new Batch(x), room: new Batch(x), hall: new Batch(x), wet: new Batch(x), top: new Batch(x), rim: new Batch(x) };
  const carpet = rgb(mix(mix("#8d8a86", accent(building), 0.16), "#ffffff", 0.45));
  const numbers = floor.primitives.filter((p) => p.kind === "text"), solid = (p: PathPrimitive) => unionD(paths(rings(p.commands)), FillRule.EvenOdd, 4);
  const plate = unionD(plates.flatMap(solid), FillRule.NonZero, 4);
  c.fill.fill(points(plate), 0, rgb(WALL));

  const spaces: PathsD = [];
  for (const p of all) {
    const kind = SPACES.find(([, fill]) => is(p.fill, fill))?.[0];
    if (kind) {
      const outlines = rings(p.commands), label = numbers.find((t) => outlines.filter((r) => inside(t.origin, r)).length % 2)?.text;
      // an unnumbered hall is walked as a corridor
      const hall = kind === "corridor" || kind === "room" && outlines.some((r) => kindOf({ kind, label, ring: r.map(([px, py]) => toWorld(x, px, py)) }) === "corridor");
      c[hall ? "hall" : kind === "room" ? "room" : "wet"].fill(outlines, 0.03, hall ? HALL : kind === "room" ? carpet : rgb(FILL[kind]));
      spaces.push(...solid(p));
    }
    if (is(p.stroke, TREAD) || (!kind && is(p.stroke, EDGE) && !is(p.fill, PLATE))) c.fill.stroke(rings(p.commands), 0.05, LINE);
  }

  const mass = differenceD(plate, spaces, FillRule.NonZero, 4), grow = (ps: PathsD, by: number) => inflatePathsD(ps, by * m, JoinType.Miter, EndType.Polygon, 2, 4);
  const deep = grow(mass, -THICK), wall = differenceD(mass, deep, FillRule.NonZero, 4), inner = grow(plate, -RIM);
  c.top.fill(points(intersectD(wall, inner, FillRule.NonZero, 4)), height, CUT);
  c.top.fill(points(differenceD(wall, inner, FillRule.NonZero, 4)), height, OUTER);
  for (const r of points([...plate, ...deep])) c.rim.walls(r, 0, height);
  return c;
}
