import type { Built, BuiltFloor, CampusScene } from "../campus/scene";
import type { walkClip } from "../interior/walkClip";
import { navGraph } from "../route/route";
import { actions, ui, type Hit } from "../ui/store";
import type { CollisionWorld } from "./collision";
import { blocks, leadsBack, nearest, outdoorSide, pushes, toward, type Door, type Sight, type Threshold } from "./doors";
import type { Point, Start } from "./motion";
import type { Interior, visit } from "./rooms/visit";
import type { join, Opened } from "./indoor/floor";
import { HALL_FLOOR } from "./hall/plan";
import { disposeFinishes } from "./indoor/finishes";
import { buildingAt, destination, inside, locationOf, type Destination } from "./places";
import { spawn } from "./spawn";
import { lighting } from "./indoor/lighting";
import { tallSpaces } from "./indoor/tallData";

export type Access = { campus: CampusScene; clip: ReturnType<typeof walkClip>; fill(b: Built): Promise<void> };
/** Walking through a door, or straight on through the open link to the next building. */
export type Crossing = "door" | "link" | null;
type Change = { begin(): void; arrive(sameFloor: boolean, crossing: Crossing): void; sync(): void; beside(): void };
type Inside = Extract<Destination, { building: Built }>;
/** Metres to a door at which the floor behind it loads, and is let go again. */
const LOAD = 15, FREE = 25;

/** The floor walked owns the scene, with the next building's drawn beside it while a link joins them.
 * Keep the current one until the next is ready. A second teleport or Escape invalidates pending loads, including late failures. */
export function travel({ campus, clip, fill }: Access, world: CollisionWorld, initial: Start, sight: Sight, change: Change) {
  let floor: Opened | null = null, photo: ReturnType<typeof visit> | null = null;
  let outside = initial, request = 0, opening: string | null = null, failed = false, crossing: Crossing = null;
  let doors: Door[] = [], live = true;
  /** The floor behind the nearest door, loaded before it is reached. `open`: drawn beside the floor walked, `link` joining the two. */
  let next: { floor: string; code: string; parts: ReturnType<typeof load>; open?: Opened; link?: ReturnType<typeof join> } | null = null;
  /** The floor that could not be loaded ahead: left alone until the walker heads elsewhere, or goes through its door. */
  let lost: string | null = null;
  /** The door just come through, until a step no longer heads for it: a landing that faces it must not lead back. */
  let used: Threshold | null = null;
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

  /** Let go of the floor loaded ahead. */
  function release() {
    next?.link?.dispose();
    next?.open?.dispose();
    next = null;
  }
  function drop() {
    if (next?.open) release();
    floor?.dispose();
    floor = null;
    photo?.dispose();
    photo = null;
  }
  function arrive(sameFloor = false) {
    const walked = crossing;
    opening = null;
    crossing = null;
    change.arrive(sameFloor, walked);
  }
  const load = (b: Built, f: BuiltFloor) =>
    Promise.all([import("./indoor/floor"), navGraph(b.id), lighting(f.id), tallSpaces(b.id), fill(b)]);
  const open = (b: Built, f: BuiltFloor, [{ openFloor }, graph, lights, spaces]: Awaited<ReturnType<typeof load>>) =>
    openFloor(b, f, graph, clip, lights, spaces, doors.filter((d) => d.floor === f.id), (code) => campus.get(code)?.name ?? code);
  function prepare(id: string | undefined) {
    const code = id?.split("/")[0] ?? "", b = campus.get(code), f = b?.floors.find((o) => o.id === id);
    if (next?.floor === f?.id) return;
    const drawn = next?.open;
    release();
    const mine = next = b && f ? { floor: f.id, code, parts: load(b, f) } : null;
    mine?.parts.then((parts) => { if (next === mine) beside(b!, f!, parts); })
      .catch(() => { if (next === mine) release(), lost = f!.id; }); // the door tries again
    if (drawn) change.beside();
    else change.sync();
  }
  /** Draw the floor loaded ahead beside the one walked, where a link between them can be walked straight through. */
  function beside(b: Built, f: BuiltFloor, parts: Awaited<ReturnType<typeof load>>) {
    if (!floor || !next) return;
    exits(b.id); // while its model still stands, for the doors' outer side
    next.open = open(b, f, parts);
    next.link = parts[0].join(floor, next.open, campus.y(f) - campus.y(floor.f));
    if (next.link.count) next.link.walk(floor);
    else {
      next.link.dispose();
      next.open.dispose();
      delete next.link, delete next.open;
    }
    change.beside();
  }
  /** Load the floor behind the door the walker is near. */
  function approach(p: Point) {
    const away = (d: Door) => Math.hypot(d.at.x - p.x, d.at.z - p.z);
    const list = doors.filter((d) => near(d, p, FREE) && (floor ? d.to && d.floor === floor.f.id : !d.to));
    const to = (d: Door) => d.to ?? d.floor;
    const rank = (d: Door) => away(d) - (to(d) === next?.floor ? 4 : 0); // between two doors, not back and forth
    const first = list.filter((d) => away(d) < LOAD).sort((a, b) => rank(a) - rank(b))[0];
    if (!first || to(first) !== lost) lost = null;
    if (first && !lost) prepare(to(first));
    else if (next && !list.some((d) => to(d) === next!.floor)) prepare(undefined);
  }

  /** Stand where `to` says, or at its door, or just beside that when `from` is free on this side too. */
  function stand(o: Opened, { point, label, bearing, door }: Inside, from?: Point) {
    const t = door && o.thresholds.find((t) => t.door === door);
    o.location = locationOf(o.b, o.f, label);
    if (!t) o.start = o.nav.land(point, label, bearing);
    else o.start = from && o.nav.clear(from.x, from.z) && o.nav.world.boom(t.x, t.z, from.x - t.x, from.z - t.z) === 1 ? { ...t, ...from } : t;
    if (t && from) used = t;
    const [x, z] = o.b.entry.center;
    outside = spawn(world, { x, z });
  }

  /** `from`: where the walker pushed a door. They keep their stride, and their spot if it is free on the other side. */
  async function go(to: Destination | Interior | null | undefined, from?: Point) {
    if (to === undefined) return;
    const id = ++request;
    failed = false;
    crossing = from ? "door" : null;
    used = null;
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
      stand(floor, to);
      return arrive(true);
    }
    if (typeof to !== "string" && from && floor && next?.open?.f === to.floor) {
      // both floors are drawn: the walker only moves from one to the other
      const left = floor;
      if (to.door && next.link?.through(to.door)) crossing = "link";
      floor = next.open;
      next = { ...next, floor: left.f.id, code: left.b.id, parts: load(left.b, left.f), open: left };
      next.link?.walk(floor);
      stand(floor, to, from);
      return arrive();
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
        const b = campus.get(code);
        if (b) outside = spawn(world, { x: b.entry.center[0], z: b.entry.center[1] });
      } else {
        const { building: b, floor: f } = to;
        const parts = await (next?.floor === f.id ? next.parts : load(b, f));
        if (id !== request) return;
        const back = from && floor?.f.id;
        drop();
        floor = open(b, f, parts);
        stand(floor, to, from);
        prepare(back); // the floor just left stays loaded for the way back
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
    prepare(t.door.floor); // stays loaded for the way back
    const left = go(null, from);
    if (from) used = t;
    return left;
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
    /** The building loaded ahead of its door. */
    get next() { return next?.code ?? null; },
    /** The building drawn beside the one walked. */
    get beside() { return next?.open ? next.code : null; },
    /** The floors drawn: the one walked and the one beside it. */
    get drawn() { return [floor, next?.open].filter((o) => !!o); },
    /** Go through the door a step from `p` pushes against, if any. */
    door(p: Point, dx: number, dz: number) {
      if (failed || opening) return;
      approach(p);
      if (used && !toward(used, dx, dz)) used = null;
      const list = floor ? floor.thresholds : doors.filter((d) => !d.to && near(d, p, 20)).map(outdoor);
      const touched = list.filter((t) => t && pushes(t, p, dx, dz)), t = touched.find((t) => t!.door.to) ?? touched[0];
      if (!t || t === used) return;
      const { door } = t, { x, z } = p, code = (d: string) => d.split("/")[0];
      if (!floor) void enterAt(t, code(door.floor), { x, z });
      else if (door.to) {
        const back = doors.find((d) => leadsBack(door, d));
        if (back) void enterAt({ ...t, door: back }, code(door.to), { x, z });
      } else if (!floor.links.some((l) => blocks(door, l.t.door))) {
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
