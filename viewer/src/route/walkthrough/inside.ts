// Walk view's indoors: the walker's floor finished as Explore walks it (explore/indoor), with the next building's beside it across a link.
import type { NavNode } from "../../../../schema/floorplan";
import type { Door } from "../../explore/doors";
import { carve } from "../../explore/indoor/carve";
import { ACROSS, hallFromC, STONE_FLOOR } from "../../explore/hall/plan";
import type { join, Opened } from "../../explore/indoor/floor";
import { isolate } from "../../explore/indoor/isolate";
import type { Opening } from "../../explore/indoor/walking/partitions";
import { toGpu } from "../../explore/indoor/toGpu";
import { disposeFinishes, finishOf } from "../../explore/indoor/surfaces/textures/finishes";
import { rise, storeys } from "../../explore/links/passage";
import { interiors, type Access, type Parts } from "../../explore/loading/interiors";
import { doorHalf } from "../../interior/planProps/props";
import { roomLight } from "../../interior/propMeshes";
import type { Stage } from "../../stage";

const DEEP = 0.35; // m either side of a guessed door's middle: both faces of a wall

/** Openings for what a route passes through that the plans draw no doorway for, a guessed door or an exit, square to the route.
 *  Without them the walk would run into a closed wall. Only a gap, no frame: nothing says a door is there. */
export function passed(nodes: NavNode[]): (Opening & { floor: string })[] {
  return nodes.flatMap((n, i) => {
    if (n.kind !== "exit" && (n.kind !== "door" || n.rot != null)) return [];
    const [p, q] = [nodes[i - 1] ?? n, nodes[i + 1] ?? n];
    return [{ floor: n.floorId, x: n.point[0], z: n.point[1], rot: Math.atan2(q.point[0] - p.point[0], q.point[1] - p.point[1]), half: doorHalf(n.w), deep: DEEP }];
  });
}

/** `changed`: other floors are drawn than before. */
export function walkInside(st: Stage, access: Omit<Access, "ready" | "finish">, changed: () => void) {
  const { campus } = access;
  let doors: Door[] | null = null;
  const rooms = interiors({ ...access, ready: toGpu(st), finish: () => finishOf(st.graphics()) }, () => doors ?? []);
  let on = "", ahead = "", token = 0;
  let floor: Opened | null = null, beside: Opened | null = null, link: ReturnType<typeof join> | null = null;
  let ground: boolean | null = null; // its visibility before the walk went indoors
  let hall: Opened["f"] | null = null; // the floor of block C that draws the Engineering hall

  function release() {
    link?.dispose();
    beside?.dispose();
    link = beside = null;
  }
  function drop() {
    release();
    if (floor) access.clip.door([], null);
    floor?.dispose();
    floor = null;
  }
  const load = (id: string): Promise<Parts> | null => {
    const b = campus.buildingOf(id), f = campus.floor(id);
    return b && f ? rooms.load(b, f) : null;
  };

  /** The other buildings' models, the ground and the lamps, as Explore has them (explore/explore.ts). */
  function settle() {
    floor?.among(new Set(beside ? [beside.f.id] : []), true);
    beside?.among(new Set(floor ? [floor.f.id] : []), true);
    const open = [floor, beside].flatMap((o) => (o ? [o.f] : [])), looks = hallFromC(open.map((f) => f.id)) ? open.find((f) => f.id === STONE_FLOOR)! : null;
    if (looks !== hall) {
      const b = campus.buildingOf(ACROSS)!; // its plain floors reach into the hall
      if (hall) isolate(b, hall, false);
      if (looks) isolate(b, looks, true);
      hall = looks;
    }
    const plain = !floor && on ? campus.floor(on) : undefined; // the walker's own until it is finished, or for good if that fails
    carve(plain?.walls ? storeys({ f: plain, pit: [], ways: [], high: [] }, campus.y(plain)).map((s) => ({ ...s, id: `plain ${s.id}` })) : [floor, beside].flatMap((o) => o ? storeys(o, campus.y(o.f)) : []));
    if (floor) ground ??= st.ground.visible, (st.ground.visible = ground && floor.f.y >= 0);
    else if (ground != null) st.ground.visible = ground, (ground = null);
    changed();
  }

  /** Draw floor `id` ("" outdoors) and load `next`, the floor the route reaches soon, ahead of it. Drawn again when the graphics setting
   * asks for another finish. */
  async function show(id: string, next: string, nodes: NavNode[]) {
    if (floor && floor.finish !== finishOf(st.graphics())) on = ahead = "", drop(), token++, settle();
    if (id === on && next === ahead) return;
    const mine = ++token, moved = id !== on;
    on = id;
    ahead = next;
    if (moved && beside?.f.id === id) {
      // across the link: both are drawn, and the floor left goes
      [floor, beside] = [beside, floor];
      release();
      settle();
    } else if (moved && floor) drop(), settle();
    else if (beside && beside.f.id !== next) release(), settle();
    const soon = next ? load(next) : null;
    soon?.catch(() => {}); // asked for again on arrival
    try {
      doors ??= await fetch("/doors.json").then((r) => r.json()).catch(() => []);
      const parts = floor || !id ? null : await load(id);
      if (mine !== token) return;
      const gaps = passed(nodes);
      const open = (f: string, p: Parts) => rooms.open(campus.buildingOf(f)!, campus.floor(f)!, p, { hurry: f === id }, gaps.filter((g) => g.floor === f));
      if (parts) {
        settle();
        const o = await open(id, parts);
        if (mine !== token) return o.dispose();
        floor = o;
        settle();
      }
      if (!floor || beside || !soon || !doors!.some((d) => d.floor === id && d.to === next)) return;
      const far = await soon;
      if (mine !== token || !floor) return;
      const o = await open(next, far);
      if (mine !== token || !floor) return o.dispose();
      beside = o;
      link = far[0].join(floor, beside);
      if (link.count) settle();
      else release();
    } catch (e) {
      console.error("walk view", id, e); // the plan's plain walls stay
      if (mine === token) settle();
    }
  }

  return {
    show,
    /** The walker's floor, or floor `id`, is drawn finished. */
    open: (id = on) => !!id && (floor?.f.id === id || beside?.f.id === id),
    /** Metres a finished floor lies over its storey at a point: on the slope to the next building. */
    slope: (id: string, x: number, z: number) => rise((doors ?? []).flatMap((d) => (d.floor === id && d.way ? [d.way] : [])), { x, z }),
    /** The building drawn beside the walker's, "" for none. */
    get beside() { return beside?.b.id ?? ""; },
    /** Light the props by the rooms' lamps. */
    light() { roomLight.value = +!!floor; },
    /** Back to the map's plain floors. */
    leave() {
      token++;
      on = ahead = "";
      const had = !!floor;
      drop();
      roomLight.value = 0;
      if (had) settle(), disposeFinishes();
    },
  };
}
