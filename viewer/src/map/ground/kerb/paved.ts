// The asphalt as one shape: every road at its width and every car park, joined, so its outline is where the kerbs run. Junctions
// get rounded corners, a sidewalk drawn over a road's edge takes that strip back. Pure; run by the bakes alone (clipper2-ts).
import { areaD, differenceD, EndType, FillRule, inflatePathsD, intersectD, JoinType, rectClipD, simplifyPathsD, unionD, type PathsD } from "clipper2-ts";
import type { Point } from "../../../../../schema/floorplan";
import { lifted, lineWidth, project, TURN_R, type OsmGround } from "../osmGround.ts";
import { painted } from "../paint/paint.ts";
import { segDist, type Seg } from "../placing.ts";

export type Doc = Pick<OsmGround, "lines" | "areas" | "points">;
/** A way over the detailed map, in world metres. */
export type Line = OsmGround["lines"][number] & { pts: Point[]; h: number };

const CORNER = 4.5, NOOK = 0.6; // m: radius of a junction's corners; gaps and spikes narrower than twice this are closed or cut
const FILLET = 0.3 * CORNER ** 2; // m²: a corner's fill is at most this; more is a median the rounding would swallow
const ALONG = 0.7, DEEP = 3.3; // |cos| from which a path runs along a road, not across; m it may lie in one and still be its sidewalk
const P = 3; // decimals: millimetres

export const toD = (ring: Point[]) => ring.map(([x, y]) => ({ x, y }));
export const toRing = (ps: PathsD) => ps.map((p) => p.map(({ x, y }): Point => [x, y]));
const grow = (ps: PathsD, by: number) => inflatePathsD(ps, by, JoinType.Round, EndType.Polygon, 2, P, 0.006);
const join = (ps: PathsD) => unionD(ps, FillRule.NonZero, P);
/** Outer rings one way, holes the other, however they were mapped. */
const area = (rings: Point[][]) => rings.map((r, i) => { const d = toD(r); return areaD(d) > 0 === (i === 0) ? d : d.reverse(); });

/** Lookup of things by the squares their box covers. */
export function cells<T>(items: T[], box: (t: T) => number[], size = 20) {
  const m = new Map<string, T[]>();
  for (const t of items) {
    const [x0, z0, x1, z1] = box(t).map((v) => Math.floor(v / size));
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) m.get(`${i},${j}`)?.push(t) ?? m.set(`${i},${j}`, [t]);
  }
  return ([x, z]: Point) => m.get(`${Math.floor(x / size)},${Math.floor(z / size)}`) ?? [];
}
export const segBox = ([a, b, h]: Seg, m = 1) => [Math.min(a[0], b[0]) - h - m, Math.min(a[1], b[1]) - h - m, Math.max(a[0], b[0]) + h + m, Math.max(a[1], b[1]) + h + m];
export const segsOf = (ls: Line[]) => ls.flatMap(({ pts, h }) => pts.slice(1).map((b, i): Seg => [pts[i], b, h]));
/** |cos| of the angle between a segment and a direction. */
export const cosTo = ([a, b]: Seg, u: Point) => Math.abs((b[0] - a[0]) * u[0] + (b[1] - a[1]) * u[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);

export const nearLines = (doc: Pick<Doc, "lines">): Line[] => doc.lines.filter((l) => l.line.some(painted)).map((l) => ({ ...l, pts: l.line.map(project), h: lineWidth(l) / 2 }));

/** Rounds the inner corners of a shape, but where that would fill more than a corner. */
function round(d: PathsD) {
  const fills = differenceD(grow(grow(d, CORNER), -CORNER), d, FillRule.NonZero, P);
  const small = fills.filter((f) => { const a = areaD(f); return a > 0.05 && a < FILLET; });
  return small.length ? join([...d, ...grow(small, 0.01)]) : d;
}

/** The asphalt's outline, solid to the left of travel (x east, z south read as x, y), holes the other way round. */
export function paved(doc: Doc, lines = nearLines(doc)): PathsD {
  const roads = lines.filter((l) => l.kind === "road"), byWidth = new Map<number, PathsD>();
  for (const l of roads) byWidth.get(l.h)?.push(toD(l.pts)) ?? byWidth.set(l.h, [toD(l.pts)]);
  const near = (kind: string) => doc.areas.filter((a) => a.kind === kind && a.rings[0].some(painted));
  const lots = near("parking").filter((a) => !/multi-storey|underground|rooftop/.test(a.tags?.parking ?? "")).flatMap((a) => join(area(a.rings.map((r) => r.map(project)))));
  const circles = (doc.points ?? []).filter((p) => p.tags.highway === "turning_circle" && painted(p.at)).map((p): PathsD[number] => {
    const [x, y] = project(p.at);
    return Array.from({ length: 48 }, (_, k) => ({ x: x + TURN_R * Math.cos((k * Math.PI) / 24), y: y + TURN_R * Math.sin((k * Math.PI) / 24) }));
  });
  const ground = near("road").flatMap((a) => join(area(a.rings.map((r) => r.map(project)))));
  const all = join([...[...byWidth].flatMap(([h, ps]) => inflatePathsD(ps, h, JoinType.Round, EndType.Round, 2, P, 0.03)), ...lots, ...ground, ...circles]);
  // the sidewalks that lie over a road's edge, and the islands
  const roadAt = cells(segsOf(roads), (s) => segBox(s, 3));
  const beside: PathsD = [];
  for (const l of lines) {
    if (l.kind !== "path" || l.crossing || lifted(l)) continue;
    for (const s of segsOf([l])) {
      const [a, b] = s, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])), at = (k: number): Point => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      let from = -1;
      for (let k = 0; k <= n; k++) {
        const p = at(Math.min(k + 0.5, n)), u: Point = [(b[0] - a[0]) / (n || 1), (b[1] - a[1]) / (n || 1)], l1 = Math.hypot(...u) || 1;
        const over = k < n ? roadAt(p).map((r) => ({ r, d: r[2] + l.h - segDist(p, r) })).filter((o) => o.d > 0) : [];
        const own = over.length > 0 && over.every(({ r, d }) => cosTo(r, [u[0] / l1, u[1] / l1]) > ALONG && d < Math.min(DEEP, r[2]));
        if (own && from < 0) from = k;
        if (!own && from >= 0) beside.push(...inflatePathsD([toD([at(from), at(k)])], l.h, JoinType.Round, EndType.Butt, 2, P, 0.03)), (from = -1);
      }
    }
  }
  const islands = near("island").flatMap((a) => join(area(a.rings.map((r) => r.map(project)))));
  const cut = differenceD(all, join([...beside, ...islands]), FillRule.NonZero, P);
  const clean = grow(grow(grow(cut, NOOK), -2 * NOOK), NOOK);
  return simplifyPathsD(join(round(clean)), 0.004).filter((p) => Math.abs(areaD(p)) > 6);
}

/** Whether a point is on a shape of outer rings and holes: how many edges lie east of it, those of its own 1 m row only (one ring runs round half the campus). */
export function on(shape: PathsD) {
  const rows = new Map<number, number[]>();
  for (const r of shape) r.forEach((a, i) => {
    const b = r[(i + 1) % r.length];
    for (let j = Math.floor(Math.min(a.y, b.y)); j <= Math.floor(Math.max(a.y, b.y)); j++) (rows.get(j) ?? rows.set(j, []).get(j)!).push(a.x, a.y, b.x, b.y);
  });
  return ([x, y]: Point) => {
    const e = rows.get(Math.floor(y)) ?? [];
    let odd = false;
    for (let k = 0; k < e.length; k += 4) if (e[k + 1] > y !== e[k + 3] > y && x < e[k] + ((y - e[k + 1]) / (e[k + 3] - e[k + 1])) * (e[k + 2] - e[k])) odd = !odd;
    return odd;
  };
}

/** Cuts a path's shape at the asphalt's edge (osmGround.ts bakeOsmGround); null where it meets none. */
export function splitter(shape: PathsD) {
  const tiles = new Map<string, PathsD>(), T = 60;
  return (ring: Point[]) => {
    const near: PathsD = [], xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)].map((v) => Math.floor(v / T));
    if (Math.hypot(xs[0], zs[0]) > 2500) return { off: [ring], over: [] };
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) near.push(...(tiles.get(`${i},${j}`) ?? tiles.set(`${i},${j}`, rectClipD({ left: i * T, top: j * T, right: (i + 1) * T, bottom: (j + 1) * T } as Parameters<typeof rectClipD>[0], shape, P)).get(`${i},${j}`)!));
    const q = [toD(ring)], over = near.length ? intersectD(q, join(near), FillRule.EvenOdd, P) : [];
    return over.length ? { off: toRing(differenceD(q, join(near), FillRule.EvenOdd, P)), over: toRing(over) } : { off: [ring], over: [] };
  };
}
