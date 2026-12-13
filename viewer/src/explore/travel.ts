import type { Built, CampusScene } from "../campus/scene";
import type { walkClip } from "../interior/walkClip";
import { navGraph } from "../route/route";
import { actions, ui, type Hit } from "../ui/store";
import type { CollisionWorld } from "./collision";
import { indoorSide, nearest, outdoorSide, pushes, type Door, type Sight, type Threshold } from "./doors";
import type { Point, Start } from "./motion";
import type { Interior, visit } from "./rooms/visit";
import type { openFloor } from "./indoor/floor";
import { HALL_FLOOR } from "./hall/plan";
import { disposeFinishes } from "./indoor/finishes";
import { buildingAt, destination, inside, locationOf, type Destination } from "./places";
import { spawn } from "./spawn";
import { lighting } from "./indoor/lighting";
import { tallSpaces } from "./indoor/tallData";

export type Access = { campus: CampusScene; clip: ReturnType<typeof walkClip>; fill(b: Built): Promise<void> };
type Change = { begin(): void; arrive(sameFloor: boolean, crossing: boolean): void; sync(): void };

/** At most one interior owns the scene. Keep the current one until the next is ready.
 * A second teleport or Escape invalidates pending loads, including late failures. */
export function travel({ campus, clip, fill }: Access, world: CollisionWorld, initial: Start, sight: Sight, change: Change) {
  let floor: ReturnType<typeof openFloor> | null = null, photo: ReturnType<typeof visit> | null = null;
  let outside = initial, request = 0, opening: string | null = null, failed = false, crossing = false;
  let doors: Door[] = [], indoors: Threshold[] = [], live = true;
  const ready = fetch("/doors.json").then((r) => r.json()).then((list) => { if (live) doors = list; }, () => {}); // without it the buttons still work
  const outdoors = new Map<Door, Threshold | null>();
  function outdoor(d: Door) {
    if (!outdoors.has(d)) outdoors.set(d, outdoorSide(world, d, sight));
    return outdoors.get(d)!;
  }
  /** Outside doors of one building, those on `floor` first. */
  function exits(code: string, floor?: string) {
    const all = doors.filter((d) => !d.to && d.floor.startsWith(code + "/") && outdoor(d));
    const own = all.filter((d) => d.floor === floor);
    return (own.length ? own : all).map((d) => outdoor(d)!);
  }
  const near = (d: Door, p: Point, r: number) => Math.abs(d.at.x - p.x) < r && Math.abs(d.at.z - p.z) < r;
  const byId = (id: string) => {
    const b = campus.get(id);
    return b && inside(b);
  };
  const hit = (h: Hit) => destination(campus, world.grid, h);
  /** Standing in ENG 122 on floor 01, looking east along the Engineering hall. */
  function atrium(): Destination | undefined {
    const b = campus.get("ENG"), f = b?.floors.find((o) => o.id === HALL_FLOOR);
    // At the west end of the court, in the aisle between the two rows of seats.
    if (b && f) return { building: b, floor: f, point: { x: -153.6, z: -276.3 }, label: "122", bearing: Math.PI / 2 };
  }

  function drop() {
    floor?.dispose();
    floor = null;
    photo?.dispose();
    photo = null;
  }
  function arrive(sameFloor = false) {
    const walked = crossing;
    opening = null;
    crossing = false;
    change.arrive(sameFloor, walked);
  }

  /** `from`: where the walker pushed a door. They keep their stride, and their spot if it is free on the other side. */
  async function go(to: Destination | Interior | null | undefined, from?: Point) {
    if (to === undefined) return;
    const id = ++request;
    failed = false;
    crossing = !!from;
    if (!from) change.begin();
    if (to === null || (typeof to === "object" && "outside" in to)) {
      drop();
      if (to) {
        const { x, z } = to.outside;
        outside = world.clear(x, z) ? { x, z, bearing: 0 } : spawn(world, to.outside);
      }
      return arrive();
    }
    const code = typeof to === "string" ? to : to.building.id;
    if (typeof to !== "string" && floor && floor.f === to.floor) {
      floor.start = floor.nav.land(to.point, to.label, to.bearing);
      floor.location = locationOf(floor.b, floor.f, to.label);
      return arrive(true);
    }
    opening = code;
    change.sync();
    exits(code); // while its model still stands, for the doors' outer side
    try {
      if (typeof to === "string") {
        const { visit } = await import("./rooms/visit");
        if (id !== request) return;
        const scene = visit(to);
        drop();
        photo = scene;
      } else {
        const { building: b, floor: f, point, label, bearing, door } = to;
        const [{ openFloor }, graph, lights, spaces] = await Promise.all([import("./indoor/floor"), navGraph(b.id), lighting(f.id), tallSpaces(b.id), fill(b)]);
        if (id !== request) return;
        drop();
        floor = openFloor(b, f, graph, clip, lights, point, label, bearing, spaces);
        const { nav } = floor;
        indoors = doors.filter((d) => d.floor === f.id).map((d) => indoorSide(nav, d));
        const t = indoors.find((t) => t.door === door);
        if (t) floor.start = from && nav.clear(from.x, from.z) && nav.world.boom(t.x, t.z, from.x - t.x, from.z - t.z) === 1 ? { ...t, ...from } : t;
      }
      const b = campus.get(code);
      if (b) {
        const [x, z] = b.entry.center;
        outside = spawn(world, { x, z });
      }
    } catch (error) {
      if (id !== request) return;
      console.error("Could not open interior", error);
      failed = true;
    }
    arrive();
  }
  /** In through one of a building's doors, or to its entrance floor when it has none. */
  function enterAt(t: Threshold | undefined, code: string, from?: Point) {
    const b = campus.get(code), to = b && inside(b, t?.door.floor);
    return go(to && t && "building" in to ? { ...to, door: t.door } : to, from);
  }
  function leaveAt(t: Threshold, from?: Point) {
    outside = t;
    return go(null, from);
  }

  return {
    get floor() { return floor; },
    get photo() { return photo; },
    get start() { return floor?.start ?? photo?.start ?? outside; },
    get opening() { return opening; },
    get failed() { return failed; },
    dismissError() { failed = false; change.sync(); },
    selected() {
      const { place, floor: selected } = ui.get();
      if (place) return go(hit(place));
      if (campus.current) return go(inside(campus.current, selected));
    },
    enter(code: Interior | null, p: Point) {
      const t = code === null && floor && nearest(exits(floor.b.id, floor.f.id), p);
      return t ? leaveAt(t) : go(code);
    },
    atrium: () => go(atrium()),
    /** From outside, the door nearest the walker. */
    async building(code: string, p?: Point) {
      await ready;
      if (live) return floor || photo || !p ? go(byId(code)) : enterAt(nearest(exits(code), p), code);
    },
    get crossing() { return crossing; },
    /** Go through the door a step from `p` pushes against, if any. */
    door(p: Point, dx: number, dz: number) {
      if (failed || opening) return;
      const list = floor ? indoors : doors.filter((d) => !d.to && near(d, p, 20)).map(outdoor);
      const t = list.find((t) => t && pushes(t, p, dx, dz));
      if (!t) return;
      const { door } = t, { x, z } = p, code = (d: string) => d.split("/")[0];
      if (!floor) void enterAt(t, code(door.floor), { x, z });
      else if (door.to) {
        const back = doors.filter((d) => d.floor === door.to && d.to === door.floor).find((d) => d.at.x === door.inner.x && d.at.z === door.inner.z);
        if (back) void enterAt({ ...t, door: back }, code(door.to), { x, z });
      } else {
        const out = outdoor(door);
        if (out) void leaveAt(out, { x, z });
      }
    },
    level: (id: string, p: Point) => floor && go(inside(floor.b, id, p)),
    teleport: (h: Hit) => go(hit(h)),
    search(q: string) {
      const list: Hit[] = q.trim() ? actions.search(q) :
        ui.get().buildings.map((b) => ({ ...b, sub: b.id })).sort((a, b) => a.name.localeCompare(b.name));
      return list.filter(hit);
    },
    map(p: Point, overview: boolean) {
      if (floor && !overview) return go(inside(floor.b, floor.f.id, p));
      const code = buildingAt(world.grid, p);
      if (code === undefined) return;
      return go(byId(code) ?? { outside: p });
    },
    dispose() { live = false; request++; drop(); disposeFinishes(); },
  };
}
