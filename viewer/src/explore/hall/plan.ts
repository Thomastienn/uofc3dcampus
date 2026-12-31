// The Engineering hall (ENG 122, 135, 135Y and the void east of them) in world metres, heights relative to ENG floor 01.
// Numbers come from the architects' plan and sections and from the floor plan data, see docs/explore.md. Guesses are marked.
import * as THREE from "three";
import type { BoxProp } from "../../../../schema/floorplan";
import type { BuiltFloor } from "../../campus/scene";

export type Rect = [x0: number, z0: number, x1: number, z1: number];
type P = [number, number];

export const HALL_FLOOR = "ENG/F01";
/** The floor at the foot of the steps. */
export const FOOT_FLOOR = "ENG/FB1";
/** The floors that look into the hall, and their height above floor 01. */
export const HALL_LEVELS: Record<string, number> = { [FOOT_FLOOR]: -4, "ENG/F01": 0, "ENG/F02": 4, "ENG/F03": 8, "ENG/F04": 12 };
export const LEVELS = [0, 4, 8, 12]; // floors 01 to 04 (data/layout.json), the basement floor is -4
export const BASEMENT = -4;
export const SLAB = -0.8; // the ceiling of floor B1 (surfaces/slabs.ts CEILING)
export const ROOF = 15.2; // underside of the flat ceiling ring

/** Edges of the hall on floor 01. */
export const WEST = -157.65; // east wall of stair 120Y
export const COURT_WEST = -155; // the terrazzo court, east of corridor 115Z
export const TOP = -138.28; // the top step and the head of stair 135Y
export const BASE = -126.53; // the foot of the steps, from here east the basement floor
export const SOUTH = -271.1; // corridor 121Z
export const NORTH = -282.4; // face of the stone wall
export const STAIR_Z: P = [-279.93, -278.33]; // stair 135Y, beside the steps on the north
export const FLIGHT = 3.4, LANDING = (BASE - TOP - 3 * FLIGHT) / 2; // its three flights and two landings, metres along x
const flights = [2, 1, 0].map((k) => ({ x: TOP + k * (FLIGHT + LANDING) + FLIGHT / 2, z: (STAIR_Z[0] + STAIR_Z[1]) / 2, rot: -Math.PI / 2, w: STAIR_Z[1] - STAIR_Z[0], d: FLIGHT, n: 8 }));
/** The stair space it climbs from. bake.ts writes STAIR there in the place of the plan's guess, so the map, routes and Explore climb one stair. */
export const STAIR_SPACE = "ENG/FB1/s43";
/** Stair 135Y: its box holds the graph's spot on both floors. */
export const STAIR: BoxProp = { kind: "stair", x: -132.4, z: -275.5, rot: 0, w: 12.6, d: 9.4, runs: flights,
  pads: flights.slice(0, 2).map((f, after) => ({ x: f.x - (FLIGHT + LANDING) / 2, z: f.z, rot: f.rot, w: f.w, d: LANDING, after })) };
/** Face of old block A, a slanted line from the north-east to the south-east corner. */
export const FACE: P[] = [[-121.28, NORTH], [-121.21, -281.86], [-120.8, -279.91], [-120.73, -279.93], [-120.32, -278],
  [-120.28, -277.74], [-119.87, -275.81], [-119.83, -275.55], [-119.42, -273.62], [-119.36, -273.37], [-118.97, -271.43], [-118.9, -271.06]];
export const faceX = (z: number) => -121.28 + (z - NORTH) / (SOUTH - NORTH) * 2.38;

/** Six white round columns along the south galleries, 6.42 m apart. */
export const COLUMN_X = [-152.9, -146.4, -140, -133.6, -127.2, -120.8];
export const COLUMN_Z = -271.4;
export const COLUMN_R = 0.25;

/** Seven risers of 4/7 m fall from the court to the basement over six treads. */
export const RISERS = 7;
export const TREAD = (BASE - TOP) / (RISERS - 1);
export const stepTop = (k: number) => BASEMENT * Math.min(k, RISERS) / RISERS;
/** The east wall of room 33 of floor B1, which lies under the steps: from here east they are solid down to the basement floor. */
export const SOLID = -130.79;
const LOW = -133.05; // west of here a walker of floor B1 fits under the steps
/** Height over floor B1 its walls may have at x, z: they end under the steps and the stair. Just below every tread, as both fall evenly. */
export const wallTop = (x: number, z: number) =>
  x > TOP && x < BASE && z > STAIR_Z[0] && z < SOUTH ? Math.max(0, -BASEMENT + BASEMENT / RISERS * ((x - TOP) / TREAD + 1)) : Infinity;
/** Floor height of the hall at x, z: the court, a step, or the basement. */
export function ground(x: number): number {
  if (x < TOP) return 0;
  if (x >= BASE) return BASEMENT;
  return stepTop(Math.floor((x - TOP) / TREAD) + 1);
}

/** Checkerboard of orange ring booths and red crosses in two rows of four, east end first (photo, 2016). Spacing is a guess. */
export const SEATS: { kind: "booth" | "cross"; x: number; z: number }[] = [-141.6, -145.1, -148.6, -152.1].flatMap((x, i) => [
  { kind: i % 2 ? "cross" : "booth", x, z: -278.1 },
  { kind: i % 2 ? "booth" : "cross", x, z: -274.5 },
] as const);

/** Orange armchairs along the rail of gallery 221Z on floor 02 (photo), two between each pair of columns. */
export const CHAIRS: P[] = [-149.65, -143.2, -136.8, -130.4].flatMap((x) => [[x - 0.9, -271.7], [x + 0.9, -271.7]] as P[]);

const inRect = ([x0, z0, x1, z1]: Rect, x: number, z: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
/** Everything the plan draws here is replaced: walls, doors, signs, light bars and facade bars whose centre falls inside. */
export const OUT: Rect = [-155.3, -282.7, -118.2, -270.95];
export const inside = (x: number, z: number) => inRect(OUT, x, z);
/** The generic floor is replaced under the court, the ceiling over the whole open hall. */
export const COURT: Rect = [COURT_WEST, NORTH - 0.1, TOP, SOUTH];
export const OPEN_CEILING: Rect = [WEST, -283, -118.3, SOUTH];
/** The facade glazing along the void and the stone wall; ground plane below the void. */
export const FACADE: Rect = [WEST, -283, -118.2, -270.95];
export const PIT: Rect = [TOP, NORTH - 0.1, -118, SOUTH];
const ALL: Rect = [-159, -283.5, -115.5, SOUTH];

/** Outward-facing planes that cut away what lies inside `r` (use with clipIntersection). */
export function prism([x0, z0, x1, z1]: Rect) {
  const plane = (nx: number, nz: number, d: number) => new THREE.Plane(new THREE.Vector3(nx, 0, nz), -d);
  return [plane(1, 0, x1), plane(-1, 0, -x0), plane(0, 1, z1), plane(0, -1, -z0)];
}

const ring = ([x0, z0, x1, z1]: Rect): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Two white columns in the frame of stair 120Y (guess: the stair's door lies between them). */
export const WEST_COLUMNS: P[] = [[WEST, -277.6], [WEST, -273]];

/** What the hall takes out of the generic treatment of a floor (indoor/decor.ts), and the outline cut out of the ground (indoor/carve.ts). */
export interface Cut {
  inside(x: number, z: number): boolean;
  floor?: THREE.Plane[]; ceiling?: THREE.Plane[];
  /** The hole in its ceiling, a convex outline. */
  open?: P[];
  /** The height its walls end at, metres over the floor. */
  wallTop?(x: number, z: number): number;
  ground: P[];
}
export function hallCut(id: string): Cut {
  if (id === FOOT_FLOOR) return { // its rooms and corridors stay as the plan has them, but for the stair and the low end of the steps
    inside: (x, z) => inRect([TOP, STAIR_Z[0], BASE, STAIR_Z[1]], x, z) || inRect([SOLID, STAIR_Z[1], BASE, SOUTH], x, z),
    open: [[TOP, NORTH], [faceX(NORTH), NORTH], [faceX(SOUTH), SOUTH], [TOP, SOUTH]], wallTop, ground: ring(PIT),
  };
  const ground = id === HALL_FLOOR; // the only other one with a floor and a ceiling there
  return { inside, floor: ground ? prism([COURT[0], COURT[1], PIT[2], COURT[3]]) : undefined, ceiling: ground ? prism(OPEN_CEILING) : undefined,
    ground: ring(ground ? PIT : ALL) };
}

const round = (x: number, z: number, r: number): P[] =>
  Array.from({ length: 8 }, (_, i) => [x + r * Math.cos((i + 0.5) * Math.PI / 4), z + r * Math.sin((i + 0.5) * Math.PI / 4)]);
/** The round column in block C's open corridor, on floors 01 and 02 (walls.ts). */
export const NORTH_COLUMN: P = [COLUMN_X[0], NORTH - 0.5];
export const inCorridor = [round(...NORTH_COLUMN, COLUMN_R / Math.cos(Math.PI / 8))];
/** Rings (closed outlines) a walker cannot enter: columns, and the seats where they are drawn (`furnished`). */
export function obstacles(level: number, furnished = true): P[][] {
  const ring = round;
  if (level === BASEMENT) return [
    ...COLUMN_X.filter((x) => ground(x) === BASEMENT).map((x) => ring(x, COLUMN_Z, COLUMN_R / Math.cos(Math.PI / 8))),
    [[LOW, STAIR_Z[1]], [BASE, STAIR_Z[1]], [BASE, SOUTH], [LOW, SOUTH]],
  ];
  return [
    ...COLUMN_X.map((x) => ring(x, COLUMN_Z, COLUMN_R / Math.cos(Math.PI / 8))),
    ...WEST_COLUMNS.map(([x, z]) => ring(x, z, 0.22 / Math.cos(Math.PI / 8))),
    ...(furnished && level === 0 ? SEATS : []).map(({ kind, x, z }) => ring(x, z, (kind === "booth" ? 1.37 : 1.3) / Math.cos(Math.PI / 8))),
    ...(furnished && level === 4 ? CHAIRS : []).map(([x, z]) => ring(x, z, 0.45 / Math.cos(Math.PI / 8))),
    ...(level >= 8 ? COLUMN_X.map((x) => ring(x, -282.6, COLUMN_R / Math.cos(Math.PI / 8))) : []),
  ];
}

/** The plan's walls with the hall opened. Walls round 122 and 135 go, and the void ring (which only began east of
 * the steps) grows to the whole hall: the head of the steps and the stair become its edge. `shell` is the index of the first
 * shell wall, `walls` follows the plan's float layout: ax, az, bx, bz. */
export function reshape(walls: Float32Array, shell: number) {
  const keep: number[] = [];
  const out = (i: number) => inRect(OUT, walls[i], walls[i + 1]) && inRect(OUT, walls[i + 2], walls[i + 3]);
  for (let i = 0; i < shell; i += 4) if (!out(i)) keep.push(...walls.subarray(i, i + 4));
  const planEnd = keep.length;
  // Shell rings are runs of connected segments: find the one through the foot of the stair's north wall.
  let from = walls.length, to = walls.length, hit = false;
  for (let i = shell, s = shell; i < walls.length; i += 4) {
    hit ||= Math.hypot(walls[i] - -126.53, walls[i + 1] - STAIR_Z[0]) < 0.05;
    const last = i + 4 >= walls.length || walls[i + 2] !== walls[i + 4] || walls[i + 3] !== walls[i + 5] ||
      (walls[i + 2] === walls[s] && walls[i + 3] === walls[s + 1]);
    if (!last) continue;
    if (hit) from = s, to = i + 4;
    s = i + 4;
    hit = false;
  }
  const ring: P[] = [[TOP, NORTH], ...FACE, [TOP, SOUTH]];
  keep.push(...walls.subarray(shell, from), ...walls.subarray(to));
  for (let i = 0; i < ring.length; i++) keep.push(...ring[i], ...ring[(i + 1) % ring.length]);
  return { walls: Float32Array.from(keep), shell: planEnd };
}

/** Floor 02 of block C, whose plan reaches 0.7 m into the hall. The photos show one stone wall up to floor 03, and west of it the corridor open over a rail. */
export const STONE_FLOOR = "ENC/F02";
/** The floor across the hall from it. Until that one is drawn, block C's draws the hall itself. */
export const ACROSS = "ENG/F02";
/** Whether block C's floor draws the hall, with these floors drawn. */
export const hallFromC = (floors: string[]) => floors.includes(STONE_FLOOR) && !floors.includes(ACROSS);
const BEHIND = NORTH - 0.3, PIERS_WEST = -147.95; // just behind the stone wall, and the wall's west end
/** How far each of block C's floors may reach south: from x on, up to z. On floor 01 only by the pit: the openings before it are links. */
const EDGES: Record<string, [x: number, z: number][]> = { "ENC/F01": [[-137, BEHIND]], [STONE_FLOOR]: [[WEST, NORTH], [PIERS_WEST, BEHIND]] };
export const reachesIn = (id: string) => id in EDGES;
/** Lines [ax, az, bx, bz, ...] of block C's floor `id` moved back out of the hall, bent where that takes them another way. */
export function setBack(id: string, lines: ArrayLike<number>): number[] {
  const edges = EDGES[id], edge = (x: number) => edges.reduce((far, [from, z]) => (x > from ? z : far), Infinity);
  const out: number[] = [];
  const add = (...l: [...P, ...P]) => { if (l[0] !== l[2] || l[1] !== l[3]) out.push(...l); };
  for (let i = 0; i < lines.length; i += 4) {
    const [ax, az, bx, bz] = [lines[i], lines[i + 1], lines[i + 2], lines[i + 3]];
    const ends = [0, ...edges.map(([x]) => (x - ax) / (bx - ax)).filter((t) => t > 0 && t < 1).sort((a, b) => a - b), 1];
    let last: P | null = null;
    for (let k = 0; k + 1 < ends.length; k++) {
      const far = edge(ax + (ends[k] + ends[k + 1]) / 2 * (bx - ax));
      const [p, q] = [ends[k], ends[k + 1]].map((t): P => [t === 1 ? bx : ax + t * (bx - ax), Math.min(far, t === 1 ? bz : az + t * (bz - az))]);
      if (last) add(...last, ...p);
      add(...p, ...q);
      last = q;
    }
  }
  return out;
}
/** Whether the line at `i` runs along that edge. */
export const overRail = (lines: ArrayLike<number>, i: number) => [i, i + 2].every((k) => Math.abs(lines[k + 1] - NORTH) < 0.001 && lines[k] > WEST - 0.001 && lines[k] < PIERS_WEST + 0.001);
/** The walked copy of that floor. `shell`: the index of its first outer wall. */
export function setBackFloor(f: BuiltFloor, shell: number): BuiltFloor {
  const plan = setBack(f.id, f.walls!.subarray(0, shell)).filter((_, i, all) => !overRail(all, i - i % 4)), outer = setBack(f.id, f.walls!.subarray(shell));
  const ring = (r: P[]) => { const l = setBack(f.id, r.flatMap((p, i) => [...p, ...r[(i + 1) % r.length]])); return l.flatMap((x, i) => (i % 4 ? [] : [[x, l[i + 1]] as P])); };
  return { ...f, walls: Float32Array.from([...plan, ...outer]), shell: plan.length, areas: f.areas?.map((a) => ({ ...a, ring: ring(a.ring) })) };
}
