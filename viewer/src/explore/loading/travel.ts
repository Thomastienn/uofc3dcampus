import type { Built } from "../../campus/scene";
import { actions, ui, type Hit } from "../../ui/store";
import type { CollisionWorld } from "../collision";
import { blocks, leadsBack, nearest, outdoorSide, pushes, toward, type Door, type Sight, type Threshold } from "../doors";
import type { Player, Point, Start } from "../motion";
import type { Opened } from "../indoor/floor";
import type { Near } from "../indoor/where";
import { ahead, flights } from "./ahead";
import { around } from "./around";
import { interiors, type Access } from "./interiors";
import type { Steps } from "../../paced";
import { disposeFinishes } from "../indoor/surfaces/textures/finishes";
import { buildingAt, destination, halls, inside, type Destination, type Hall } from "../places";
import { across, bars, open } from "../links/passage";
import { spawn } from "../spawn";

/** Walking through a door, or on through an open way to the next building. */
export type Crossing = "door" | "link" | null;
type Change = { begin(): void; arrive(sameFloor: boolean, crossing: Crossing): void; sync(): void; beside(): void };
type Inside = Extract<Destination, { building: Built }>;

/** `ground`: done once the outdoor map is whole, as where one comes out of a door is read off it.
 * The floor walked owns the scene, with the next buildings' drawn beside it while links join them (around.ts).
 * Keep the current one until the next is ready. A second teleport or Escape invalidates pending loads, including late failures. */
export function travel(access: Access, world: CollisionWorld, initial: Start, sight: Sight, change: Change, ground: Promise<void>) {
  const { campus } = access;
  let floor: Opened | null = null;
  let outside: Start | (() => Start) = initial, request = 0, opening: string | null = null, failed = false, crossing: Crossing = null;
  let doors: Door[] = [], live = true;
  const near = around(interiors(access, () => doors), outdoorsOf, campus.y, campus.raise, (drawn) => { if (live) drawn ? change.beside() : change.sync(); });
  /** The door just come through, until a step no longer heads for it: a landing that faces it must not lead back. */
  let used: Threshold | null = null;
  const ready = fetch("/doors.json").then((r) => r.json()).then(async (list) => { await ground; if (live) doors = list; }, () => {}); // without it the buttons still work
  const outdoors = new Map<Door, Threshold | null>();
  function outdoor(d: Door) {
    if (!outdoors.has(d)) outdoors.set(d, outdoorSide(world, d, sight));
    return outdoors.get(d)!;
  }
  /** Find the outside of all of a building's doors, some 10 ms of rays against its model. */
  function* outdoorsOf(code: string): Steps<void> {
    for (const d of doors) if (!d.to && d.floor.startsWith(code + "/")) outdoor(d), yield;
  }
  /** Outside doors of one building, those on `floor` first. */
  function exits(code: string, floor?: string) {
    const all = doors.filter((d) => !d.to && d.floor.startsWith(code + "/") && outdoor(d));
    const own = all.filter((d) => d.floor === floor);
    return (own.length ? own : all).map((d) => outdoor(d)!);
  }
  const byDoor = (d: Door, p: Point, r: number) => Math.abs(d.at.x - p.x) < r && Math.abs(d.at.z - p.z) < r;
  const byId = (id: string) => {
    const b = campus.get(id);
    return b && inside(b);
  };
  const hit = (h: Hit) => destination(campus, world.grid, h);
  function hall(code: Hall): Destination | undefined {
    const { floor: id, point, label, bearing } = halls[code], b = campus.get(code), f = b?.floors.find((o) => o.id === id);
    if (b && f) return { building: b, floor: f, point, label, bearing };
  }

  const turned = (to: Destination | undefined, bearing: number) => to && { ...to, bearing };

  /** Walk another floor, or outdoors. The one left stays ready for the way back until the walker is far from it. */
  function walk(to: Opened | null, stairs?: ReadonlyMap<string, number>) {
    if (floor) near.put({ b: floor.b, f: floor.f, pace: {}, ready: Promise.resolve(floor), opened: floor, joins: floor.join });
    floor = to;
    if (!to) access.clip.door([], null);
    near.walk(to, stairs);
  }
  function arrive(sameFloor = false) {
    const walked = crossing;
    opening = null;
    crossing = null;
    change.arrive(sameFloor, walked);
  }
  let drawn: ReadonlyMap<string, number> = new Map();
  let wanted = "";
  /** Keep the floors behind the doors round the walker ready, nearest first. */
  function approach(p: Point) {
    if (failed || opening) return;
    const ids = ahead(floor && { id: floor.f.id, stairs: floor.stairs }, doors, p, near.has), key = (floor?.f.id ?? "") + ">" + ids.join();
    if (floor) near.climbs(drawn = flights(floor.stairs, p, drawn));
    if (key === wanted) return;
    wanted = key;
    near.want(ids.flatMap((id) => {
      const b = campus.get(id.split("/")[0]), f = b?.floors.find((o) => o.id === id);
      return b && f ? [{ b, f }] : [];
    }));
  }

  /** Stand where `to` says, or at its door, or just beside that when `from` is free on this side too. */
  function stand(o: Opened, { point, label, bearing, door }: Inside, from?: Point) {
    const t = door && o.thresholds.find((t) => t.door === door);
    if (from && door && open(door)) o.start = { ...from, bearing: 0 }; // one space: the walker is there already
    else if (!t) o.start = o.nav.land(point, label, bearing);
    else o.start = from && o.nav.clear(from.x, from.z) && o.nav.world.boom(t.x, t.z, from.x - t.x, from.z - t.z) === 1 ? { ...t, ...from } : t;
    if (t && from) used = t;
    const [x, z] = o.b.entry.center;
    outside = () => spawn(world, { x, z }); // 12 ms: only for one who leaves by no door
  }

  /** `from`: where the walker pushed a door. They keep their stride, and their spot if it is free on the other side. */
  async function go(to: Destination | null | undefined, from?: Point) {
    if (to === undefined) return;
    const id = ++request;
    failed = false;
    crossing = !from ? null : to && "door" in to && to.door && open(to.door) ? "link" : "door";
    used = null;
    if (!from) change.begin();
    if (to === null || "outside" in to) {
      walk(null);
      if (to) {
        const { x, z } = to.outside;
        outside = world.clear(x, z) ? { x, z, bearing: 0 } : spawn(world, to.outside);
      }
      return arrive();
    }
    if (floor && floor.f === to.floor) {
      stand(floor, to);
      return arrive(true);
    }
    const { building: b, floor: f } = to;
    const n = near.take(b, f);
    if (!n.opened) {
      opening = b.id;
      change.sync();
    }
    try {
      const o = n.opened ?? await n.ready!;
      if (id !== request) return live ? near.put(n) : o.dispose();
      walk(o);
      stand(o, to, from);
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
    const left = go(null, from);
    if (from) used = t;
    return left;
  }

  return {
    get floor() { return floor; },
    get start() {
      if (floor) return floor.start;
      return outside = typeof outside === "function" ? outside() : outside;
    },
    get opening() { return opening; },
    get failed() { return failed; },
    dismissError() { failed = false; change.sync(); },
    selected() {
      const { place, floor: selected } = ui.get();
      if (place) return go(hit(place));
      if (campus.current) return go(inside(campus.current, selected));
    },
    /** Out through the nearest outside door. */
    leave(p: Point) {
      const t = floor && nearest(exits(floor.b.id, floor.f.id), p);
      return t ? leaveAt(t) : go(null);
    },
    hall: (code: Hall) => go(hall(code)),
    /** From outside, the door nearest the walker. */
    async building(code: string, p?: Point) {
      await ready;
      if (live) return floor || !p ? go(byId(code)) : enterAt(nearest(exits(code), p), code);
    },
    get crossing() { return crossing; },
    approach,
    /** The buildings made ready behind the doors round the walker. */
    get near() { return near.codes; },
    /** Those drawn beside the one walked. */
    get beside() { return near.drawn.map((o) => o.b.id).filter((code) => code !== floor?.b.id); },
    /** The floors drawn: the one walked and those beside it. */
    get drawn() { return [...floor ? [floor] : [], ...near.drawn]; },
    /** Half way along a stair the floor it leads to is walked, once it is ready. Returns how far that moves the walker's height in the
     * world (a low storey is climbed as high as any), or null. */
    climb(p: Player): number | null {
      const s = !crossing && !opening && floor?.stairs.swap(p), o = s && near.built(s.to);
      if (!s || !o || !floor) return null;
      const was = campus.y(floor.f) + s.by, next = { x: p.x, y: p.y - s.by, z: p.z };
      request++; // what was still on its way is not wanted from here
      failed = false;
      used = null;
      near.take(o.b, o.f);
      walk(o, drawn = flights(o.stairs, next, drawn));
      p.y = next.y;
      o.start = { x: p.x, z: p.z, bearing: -p.yaw };
      return campus.y(o.f) - was;
    },
    /** Go through the door a step from `p` pushes against, if any, or on into the next building where a way there is open. */
    door(p: Player, dx: number, dz: number) {
      if (failed || opening || Math.abs(p.y) > 0.5) return;
      if (used && !toward(used, dx, dz)) used = null;
      const end = floor?.ends(p), w = floor?.ways.find(({ way, door }) => across(way, p) || end && near.built(door.to!)?.nav.clear(p.x, p.z)), beyond = w && doors.find((d) => leadsBack(w.door, d));
      if (beyond) return void enterAt({ x: p.x, z: p.z, bearing: 0, ux: 0, uz: 0, door: beyond }, beyond.floor.split("/")[0], { x: p.x, z: p.z });
      const list = floor ? floor.thresholds : doors.filter((d) => !d.to && byDoor(d, p, 20)).map(outdoor);
      const touched = list.filter((t) => t && pushes(t, p, dx, dz)), t = touched.find((t) => t!.door.to) ?? touched[0];
      if (!t || t === used) return;
      const { door } = t, { x, z } = p, code = (d: string) => d.split("/")[0];
      if (!floor) void enterAt(t, code(door.floor), { x, z });
      else if (door.to) {
        const back = doors.find((d) => leadsBack(door, d));
        if (back) void enterAt({ ...t, door: back }, code(door.to), { x, z });
      } else if (!floor.ways.some((w) => bars(w, door)) && !floor.thresholds.some((l) => l.door.to && blocks(door, l.door))) {
        const out = outdoor(door);
        if (out) void leaveAt(out, { x, z });
      }
    },
    /** Build the floor walked again, and let go of those kept: the graphics setting asks for another finish. The old one goes first,
     * as two copies of a floor undo each other. */
    redo(p: Point, bearing: number) {
      if (!floor) return;
      const { b, f } = floor;
      walk(null);
      near.want([]);
      wanted = "";
      void go({ building: b, floor: f, point: { x: p.x, z: p.z }, bearing } as Inside);
    },
    /** The same spot on another floor, so a stair or elevator comes out of itself, still looking the same way. */
    level: (id: string, p: Point, bearing: number) => floor && go(turned(inside(floor.b, id, p), bearing)),
    visit: ({ floor: id, stand }: Near) => floor && go(turned(inside(floor.b, id, stand), stand.bearing)),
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
    dispose() { live = false; request++; walk(null); near.dispose(); disposeFinishes(); },
  };
}
