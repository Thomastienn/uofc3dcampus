// Decorative street life on the core main campus and the other sites in osm_life.json (Foothills), outdoors only: people,
// cafe tables, planters, ATMs and vending machines (models/_props), anchored to mapped benches, picnic tables, outdoor
// seating, plazas and walkways. Scenery only: no tags, no search. Pure and deterministic (no Math.random), so rebakes
// give the same campus; bake.ts runs it.
import type { Point } from "../../../schema/floorplan";
import { inside } from "../geometry.ts";
import { hash, kerb, project, segDist, WIDTH, KIND_WIDTH, type OsmGround, type Seg } from "./osmGround.ts";

/** data/osm_life.json (scripts/fetch_life.py), all [lat, lon]. */
export interface LifeData { grounds: number[][]; sites?: number[][][]; buildings: number[][][]; seating: number[][]; atms: number[][]; vending: number[][] }

/** What the placement reads, in world metres. */
export interface LifeScene {
  /** The campus grounds ring. */
  grounds: Point[];
  /** Grounds rings of other campuses, each filled on its own (campusLife). */
  sites?: Point[][];
  /** Most walkers on these grounds; unset: WALKERS. */
  walkers?: number;
  buildings: Point[][];
  /** Water, woods and parking: nothing stands there. */
  keepOut: Point[][];
  plazas: Point[][];
  /** Roads and walkways with their half width; walk: a walkway people may be drawn walking along. */
  ways: { line: Point[]; half: number; kind: "road" | "path" | "rail"; walk: boolean }[];
  doors: Point[];
  trees: Point[];
  /** Mapped street furniture already drawn: flat x, z, turn per kind. */
  mapped: Record<string, number[]>;
  seating: Point[];
  atms: Point[];
  vending: Point[];
}

/** West of this (m) is the University District, not the main campus (as scripts/fetch_osm.py in_core). */
const WEST = -780;
/** Metres kept free around a door, on top of the thing's own radius. */
const DOOR = 4;
const RADIUS = { cafe_table: 1.1, planter: 0.8, atm: 0.5, vending: 0.6, person_standing: 0.35, person_walking: 0.35 };
type Kind = keyof typeof RADIUS | "person_sitting";
/** Most walkers and planters: enough to look lived in, few enough for phones. */
const WALKERS = 70, PLANTERS = 36;
/** Most walkers on another site: far less ground than the main campus. */
const SITE_WALKERS = 12;

const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Deterministic 0..1 per spot; salt gives independent draws. */
const noise = ([x, z]: Point, salt = 0) => hash(Math.round(x * 10) + salt, Math.round(z * 10));
/** rotation.y that turns a model's front (local +z) from `from` towards `to`. */
const face = (from: Point, to: Point) => Math.atan2(to[0] - from[0], to[1] - from[1]);
const points = (xzt: number[] = []) => Array.from({ length: xzt.length / 3 }, (_, i): Point => [xzt[3 * i], xzt[3 * i + 1]]);
const edges = (ring: Point[]) => ring.slice(1).map((b, i): Seg => [ring[i], b, 0]);

/** Spots every `step` metres along a line (carried over between its segments), with the direction of travel. */
function along(line: Point[], step: number) {
  const out: { p: Point; d: Point }[] = [];
  let left = step / 2;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], len = dist(a, b);
    if (!len) continue;
    const d: Point = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    for (; left < len; left += step) out.push({ p: [a[0] + d[0] * left, a[1] + d[1] * left], d });
    left -= len;
  }
  return out;
}

/** Offsets around a spot on a 2.4 m grid, nearest first. */
const AROUND = [-3, -2, -1, 0, 1, 2, 3].flatMap((i) => [-3, -2, -1, 0, 1, 2, 3].map((j): Point => [i * 2.4, j * 2.4]))
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));

/** The decorations per kind, flat x, z, turn like the mapped props. */
export function streetLife(s: LifeScene): Record<string, number[]> {
  const out: Partial<Record<Kind, number[]>> = {};
  const boxed = (rings: Point[][]) => rings.map((ring) => {
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
    return { ring, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
  });
  const buildings = boxed(s.buildings), keepOut = boxed(s.keepOut);
  const within = (p: Point, list: typeof buildings, m: number) => list.some(({ ring, box: [x0, z0, x1, z1] }) =>
    p[0] > x0 - m && p[0] < x1 + m && p[1] > z0 - m && p[1] < z1 + m && (inside(p, ring) || edges(ring).some((e) => segDist(p, e) < m)));
  const segs = s.ways.flatMap((w) => w.line.slice(1).map((b, i) => ({ s: [w.line[i], b, w.half] as Seg, kind: w.kind })));
  const near = (p: Point, m: number) => segs.filter(({ s: [a, b] }) => p[0] > Math.min(a[0], b[0]) - m && p[0] < Math.max(a[0], b[0]) + m &&
    p[1] > Math.min(a[1], b[1]) - m && p[1] < Math.max(a[1], b[1]) + m);
  /** Things standing on the ground, with their radius. */
  const taken: [Point, number][] = [
    ...Object.values(s.mapped).flatMap((v) => points(v).map((p): [Point, number] => [p, 0.9])),
    ...s.trees.map((p): [Point, number] => [p, 0.5]),
  ];

  /** On the campus grounds, outside buildings and keep-out areas, away from doors and other things. */
  const open = (p: Point, r: number, door = DOOR) => p[0] > WEST && inside(p, s.grounds) && !within(p, buildings, r + 0.3) &&
    !within(p, keepOut, r) && !s.doors.some((d) => dist(p, d) < door + r) && !taken.some(([q, o]) => dist(p, q) < r + o);
  /** open, and wholly off every road, walkway and track. */
  const clear = (p: Point, r: number) => open(p, r) && !near(p, 12).some(({ s: w }) => segDist(p, w) < w[2] + r);
  const put = (kind: Kind, p: Point, turn: number, r = kind === "person_sitting" ? 0 : RADIUS[kind]) => {
    (out[kind] ??= []).push(r1(p[0]), r1(p[1]), r2(turn));
    if (r) taken.push([p, r]);
  };
  /** The first `n` clear spots around `at` for things of radius r, each placed as it is found. */
  const cluster = (at: Point, kind: keyof typeof RADIUS, n: number, turn: (p: Point) => number, from = 0) => {
    const placed: Point[] = [];
    for (const [dx, dz] of AROUND) {
      if (placed.length >= n) break;
      const p: Point = [at[0] + dx, at[1] + dz];
      if (Math.hypot(dx, dz) < from || !clear(p, RADIUS[kind])) continue;
      put(kind, p, turn(p));
      placed.push(p);
    }
    return placed;
  };

  // sitters share the bench's origin (models/_props/refpack/REFS.md), so the bench's own x, z, turn seats them
  for (const kind of ["bench", "bench_backless"]) {
    const v = s.mapped[kind] ?? [];
    points(v).forEach((p, i) => p[0] > WEST && inside(p, s.grounds) && !within(p, buildings, 0) && noise(p) < 0.6 && put("person_sitting", p, v[3 * i + 2]));
  }

  // ATMs and vending machines only where one is mapped outdoors, stepped off a walkway and facing it, with someone using it
  for (const kind of ["atm", "vending"] as const)
    for (const at of kind === "atm" ? s.atms : s.vending) {
      const k = kerb(at, segs.map((x) => x.s), 15, RADIUS[kind] + 0.1);
      const onWay = near(at, 12).some(({ s: w }) => segDist(at, w) < w[2] + RADIUS[kind]);
      const p: Point = onWay ? [k.x, k.z] : at, turn = k.turn;
      if (!clear(p, RADIUS[kind])) continue;
      put(kind, p, turn);
      const user: Point = [p[0] + Math.sin(turn) * 1.1, p[1] + Math.cos(turn) * 1.1];
      if (open(user, RADIUS.person_standing)) put("person_standing", user, face(user, p));
    }

  // mapped outdoor seating: a few cafe tables, someone standing by them, two planters at the edge
  for (const at of s.seating) {
    const tables = cluster(at, "cafe_table", 4, (p) => noise(p) * 6.28);
    if (!tables.length) continue;
    cluster(tables[0], "person_standing", 1, (p) => face(p, tables[0]), 1.5);
    cluster(at, "planter", 2, () => 0, 4);
  }

  // someone standing by most picnic tables
  const picnic = points(s.mapped.picnic_table).filter((p) => p[0] > WEST);
  for (const p of picnic) if (noise(p, 1) < 0.7) cluster(p, "person_standing", 1, (q) => face(q, p), 1.5);

  // planters just inside the edges of plazas
  const spots = s.plazas.flatMap((ring) => along(ring, 14).map(({ p, d }): Point => {
    const a: Point = [p[0] - d[1] * 1.2, p[1] + d[0] * 1.2];
    return inside(a, ring) ? a : [p[0] + d[1] * 1.2, p[1] - d[0] * 1.2];
  }));
  let planters = 0;
  for (const p of spots.sort((a, b) => noise(a, 2) - noise(b, 2))) {
    if (planters >= PLANTERS) break;
    if (!clear(p, RADIUS.planter) || points(out.planter).some((q) => dist(p, q) < 8)) continue;
    put("planter", p, 0);
    planters++;
  }

  // walkers along walkways, to one side of the centre line (the line routes follow), never on a road
  const steps = s.ways.filter((w) => w.walk).flatMap((w) => along(w.line, 25).map((a) => ({ ...a, half: w.half })));
  let walkers = 0;
  for (const { p, d, half } of steps.sort((a, b) => noise(a.p, 3) - noise(b.p, 3))) {
    if (walkers >= (s.walkers ?? WALKERS)) break;
    const side = noise(p, 4) < 0.5 ? 1 : -1, off = Math.max(half - 0.25, 0.8) * side;
    const q: Point = [p[0] - d[1] * off, p[1] + d[0] * off];
    if (!open(q, RADIUS.person_walking) || points(out.person_walking).some((o) => dist(q, o) < 15)) continue;
    if (near(q, 12).some(({ s: w, kind }) => segDist(q, w) < (kind === "path" ? 0.75 : w[2] + RADIUS.person_walking))) continue;
    const dir = noise(p, 5) < 0.5 ? 1 : -1;
    put("person_walking", q, Math.atan2(d[0] * dir, d[1] * dir));
    walkers++;
  }
  return out as Record<string, number[]>;
}

/** streetLife on the main campus, then on each other site on its own, so a site never takes the main campus's walkers. */
export function campusLife(s: LifeScene): Record<string, number[]> {
  const out = streetLife(s);
  for (const grounds of s.sites ?? [])
    for (const [kind, v] of Object.entries(streetLife({ ...s, grounds, walkers: SITE_WALKERS }))) (out[kind] ??= []).push(...v);
  return out;
}

/** The scene from the data files: doc (osm_ground.json), life (osm_life.json), the mapped props in world metres, doors
 *  (building entrances [lat, lon] and plan exits in world metres) and outdoor vending places (places.json) in world metres. */
export function lifeScene(doc: OsmGround, life: LifeData, mapped: Record<string, number[]>, entrances: number[][], exits: Point[], vending: Point[]): LifeScene {
  const rings = (...kinds: string[]) => doc.areas.filter((a) => kinds.includes(a.kind)).map((a) => a.rings[0].map(project));
  return {
    grounds: life.grounds.map(project),
    sites: life.sites?.map((r) => r.map(project)),
    buildings: life.buildings.map((r) => r.map(project)),
    keepOut: rings("water", "wood", "parking"),
    plazas: rings("plaza"),
    ways: doc.lines.map((l) => ({
      line: l.line.map(project), kind: l.kind, half: (WIDTH[l.highway ?? ""] ?? KIND_WIDTH[l.kind]) / 2,
      walk: l.kind === "path" && l.highway !== "steps",
    })),
    doors: [...entrances.map(project), ...exits],
    trees: doc.trees.map(project),
    mapped,
    seating: life.seating.map(project),
    atms: life.atms.map(project),
    vending: [...life.vending.map(project), ...vending],
  };
}
