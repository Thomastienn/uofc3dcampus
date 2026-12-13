import type { Built, CampusScene } from "../campus/scene";
import type { walkClip } from "../interior/walkClip";
import { navGraph } from "../route/route";
import { actions, ui, type Hit } from "../ui/store";
import type { CollisionWorld } from "./collision";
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
export function travel({ campus, clip, fill }: Access, world: CollisionWorld, initial: Start, change: Change) {
  let floor: ReturnType<typeof openFloor> | null = null, photo: ReturnType<typeof visit> | null = null;
  let outside = initial, request = 0, opening: string | null = null, failed = false;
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
  function arrive(sameFloor = false, crossing = false) {
    opening = null;
    change.arrive(sameFloor, crossing);
  }

  async function go(to: Destination | Interior | null | undefined, crossing = false) {
    if (to === undefined) return;
    const id = ++request;
    failed = false;
    if (!crossing) change.begin();
    if (to === null || (typeof to === "object" && "outside" in to)) {
      drop();
      if (to) {
        const { x, z } = to.outside;
        outside = world.clear(x, z) ? { x, z, bearing: 0 } : spawn(world, to.outside);
      }
      return arrive(false, crossing);
    }
    const code = typeof to === "string" ? to : to.building.id;
    if (typeof to !== "string" && floor && floor.f === to.floor) {
      floor.start = floor.nav.land(to.point, to.label, to.bearing);
      floor.location = locationOf(floor.b, floor.f, to.label);
      return arrive(true);
    }
    opening = code;
    change.sync();
    try {
      if (typeof to === "string") {
        const { visit } = await import("./rooms/visit");
        if (id !== request) return;
        const scene = visit(to);
        drop();
        photo = scene;
      } else {
        const { building: b, floor: f, point, label, bearing } = to;
        const [{ openFloor }, graph, lights, spaces] = await Promise.all([import("./indoor/floor"), navGraph(b.id), lighting(f.id), tallSpaces(b.id), fill(b)]);
        if (id !== request) return;
        drop();
        floor = openFloor(b, f, graph, clip, lights, point, label, bearing, spaces);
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
    arrive(false, crossing);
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
    enter: (code: Interior | null) => go(code),
    atrium: () => go(atrium()),
    building: (code: string) => go(byId(code)),
    cross: (code: string, p: Point) => go(byId(code) ?? { outside: p }, true),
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
    dispose() { request++; drop(); disposeFinishes(); },
  };
}
