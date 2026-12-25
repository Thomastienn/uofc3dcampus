// Halls a plan draws past its floor's outline (a bridge, a way to the next building), cut in two there. Explore gives the part past it a
// floor and walls of its own (explore/indoor/walking/strays.ts). Run by the bake alone.
import { areaD, differenceD, EndType, FillRule, inflatePathsD, JoinType, unionD, type PathsD } from "clipper2-ts";
import type { Point } from "../../../../schema/floorplan";

const LEAST = 4, NARROW = 0.8; // m2 and m: a part smaller or narrower than this is only two lines that differ

const path = (ring: Point[]) => ring.map(([x, y]) => ({ x, y })), whole = (ps: PathsD, m: number) => ps.filter((p) => areaD(p) * m * m > LEAST);

/** The parts of a hall on the plate and past it, or the hall as it is if it stays on it. `plate`: the floor's outlines; one inside another is an opening in the floor, no end of it. `m`: metres per unit. */
export function atOutline(plate: Point[][], m: number) {
  const full = plate.length ? unionD(plate.map(path).map((p) => (areaD(p) < 0 ? p.reverse() : p)), FillRule.NonZero, 4) : [];
  return (hall: Point[]): Point[][] => {
    if (!full.length) return [hall];
    const past = whole(differenceD([path(hall)], full, FillRule.NonZero, 4), m).filter((p) => inflatePathsD([p], -NARROW / 2 / m, JoinType.Miter, EndType.Polygon, 2, 4).length);
    const on = past.length ? whole(differenceD([path(hall)], past, FillRule.NonZero, 4), m) : [];
    return on.length ? [...on, ...past].map((p) => p.map(({ x, y }): Point => [x, y])) : [hall];
  };
}
