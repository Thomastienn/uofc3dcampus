import type * as THREE from "three";
import type { BBox, NavNode } from "../../../schema/floorplan";
import type { LayoutEntry } from "./building";
import type { Xform } from "../geometry";
import type { RoomRef } from "../ui/store";
import { buildingId, floorIn, floorY, resolve, type Room } from "./floors.ts";
import type { Look } from "./plan/floorBatch";
import type { Area } from "./selection/underTap";

export interface BuiltFloor {
  id: string;
  level: string;
  order: number;
  /** Metres above the building's ground floor (layout.json), at explode 1. */
  y: number;
  group: THREE.Group;
  x: Xform;
  region: BBox;
  rooms: Room[];
  guessedStairs?: true;
  /** Room number tags, made when the building is first selected (roomTags). */
  tags?: THREE.Group;
  /** Plan and shell walls as world [ax, az, bx, bz, ...], once the floors are filled: route/line/smooth.ts keeps the route off them. */
  walls?: Float32Array;
  /** What a tap on the floor lands on (underTap.ts), once the floors are filled. */
  areas?: Area[];
  /** Metres drawn higher than it is, for the moment (raise): Explore walks a low storey as high as any. */
  raised?: number;
  /** Index in `walls` of the first shell wall, when `walls` was edited (explore/hall): else it follows from the shell mesh. */
  shell?: number;
}
export interface Built {
  id: string;
  name: string;
  entry: LayoutEntry;
  /** World y of its ground floor (the group's y). */
  base: number;
  group: THREE.Group;
  floors: BuiltFloor[];
  /** Fetch the floors' geometry and raster plans into their groups: once, when the building first shows its floors. */
  fill: () => Promise<void>;
  /** Free what fill() loaded, once its floors are hidden behind the exterior model. */
  unload: () => void;
}

export type CampusScene = ReturnType<typeof campusScene>;

/** The campus's loaded buildings and their floors: the selected building and floor, the floor spacing (explode) and every
 *  floor's height. `ground`: the terrain height, for graph nodes outside the buildings. */
export function campusScene(ground: (x: number, z: number) => number) {
  const built = new Map<string, Built>();
  /** Floor -> its building, so y() costs no id lookup (restackProps calls it per prop). */
  const owner = new Map<BuiltFloor, Built>();
  let current: Built | null = null;
  let explode = 1;
  /** Floors above the shown one and its vector plan, hidden by showFloor until the next. */
  let hidden: THREE.Object3D[] = [];
  /** The parts it gave a look (plan/floorBatch.ts), until the next. */
  let looked: THREE.Object3D[] = [];
  const of = (floorId: string) => floorIn(built, floorId);

  return {
    /** Selected building, or null for the whole campus. */
    get current() {
      return current;
    },
    /** Floor spacing: 1 is the real storey heights. */
    get explode() {
      return explode;
    },
    add(b: Built) {
      built.set(b.id, b);
      for (const f of b.floors) owner.set(f, b);
    },
    buildings: () => built.values(),
    ids: () => built.keys(),
    /** Loaded building by its code. */
    get: (id: string) => built.get(id),
    /** Loaded building of a floor id, even when that floor is not loaded. */
    buildingOf: (floorId: string) => built.get(buildingId(floorId)),
    floor: (floorId: string) => of(floorId)?.[1],
    /** World y of a floor at the current floor spacing. */
    y: (f: BuiltFloor) => floorY(owner.get(f)!, f, explode) + (f.raised ?? 0),
    /** Draw a floor `by` metres higher than it is. */
    raise(f: BuiltFloor, by: number) {
      f.group.position.y += by - (f.raised ?? 0);
      f.raised = by;
    },
    /** Height of a graph node: its floor's at floor spacing ex; outdoor nodes on their bridge deck (y), else on the ground.
     *  A route point partway up a stair (route/line/climb.ts `lift`): that share of the way to the floor it climbs to. */
    nodeY(n: NavNode & { lift?: { floorId: string; t: number } }, ex = explode): number {
      const at = (floorId: string) => {
        const bf = of(floorId);
        return bf ? floorY(bf[0], bf[1], ex) : n.y ?? ground(n.point[0], n.point[1]);
      };
      const y = at(n.floorId);
      return n.lift ? y + (at(n.lift.floorId) - y) * n.lift.t : y;
    },
    resolve: (r: RoomRef) => resolve(built, r),
    setExplode(v: number) {
      explode = v;
      for (const b of built.values()) for (const f of b.floors) f.group.position.y = f.y * explode;
    },
    select(id: string | null) {
      return (current = id ? built.get(id) ?? null : null);
    },
    /** Show one floor of the selected building with the floors above cut away and only its room tags. Null shows the stack without overlapping numbers.
     *  `also`: other open buildings (a route's next one), cut away above that floor's height too.
     *  Returns the floor, undefined when it is not in the selected building. */
    showFloor(floorId: string | null, also: Iterable<Built> = []) {
      for (const o of hidden) o.visible = true;
      for (const o of looked) delete o.userData.look;
      hidden = [];
      looked = [];
      const f = current?.floors.find((x) => x.id === floorId);
      // the picked floor's room tags only: floors below it stay drawn, and tags show through floors
      for (const b of built.values()) for (const o of b.floors) if (o.tags) o.tags.visible = b === current && o === f;
      if (!current || !f) return undefined;
      const hide = (o: THREE.Object3D) => {
        if (o.visible) hidden.push(o);
        o.visible = false;
      };
      for (const o of current.floors) if (o.order > f.order) hide(o.group); // cut away floors above
      const top = floorY(current, f, explode) + 1; // m: a neighbour's floor level with this one, give or take, stays
      for (const b of also) if (b !== current) for (const o of b.floors) if (floorY(b, o, explode) > top) hide(o.group);
      for (const c of f.group.children) if (c.name === "fill" || c.name === "line") hide(c);
      const look = (o: THREE.Object3D, as: Look) => ((o.userData.look = as), o);
      looked = current.floors.flatMap(({ order, group: { children } }) => order < f.order ? children.map((c) => look(c, "below"))
        : order === f.order ? children.filter((c) => c.name === "wall").map((c) => look(c, "cut")) : []);
      return f;
    },
  };
}
