// The route's buildings opened on the map: in follow view, and on the 2D map, where the line would run over roofs. The walker's own is
// selected, at the floor they are on; the pick before it comes back after.
import type { NavNode } from "../../../../schema/floorplan";
import { free, type Mode } from "../../camera/camera.ts";
import type { Built, BuiltFloor, CampusScene } from "../../campus/scene";
import { ui } from "../../ui/store.ts";

/** Building -> the floor the route next uses there from path node i on, or used last once it is through. `floors`: the floor of each path node;
 *  `buildingOf`: its building, undefined outdoors. */
export function routeFloors(floors: string[], i: number, buildingOf: (floorId: string) => string | undefined): Map<string, string> {
  const at = new Map<string, string>();
  for (const f of [...floors.slice(i), ...floors.slice(0, i).reverse()]) {
    const b = buildingOf(f);
    if (b && !at.has(b)) at.set(b, f);
  }
  return at;
}

interface OpenHooks {
  mode(): Mode;
  /** Codes of the buildings near the walker, besides their own. */
  near(): Iterable<string>;
  select(id: string | null, frame: boolean): void;
  showFloor(floorId: string): void;
  showExteriors(renew?: boolean): void;
}

export function routeOpen(campus: CampusScene, hooks: OpenHooks) {
  let path: NavNode[] | null = null;
  const pick = () => ({ b: campus.current?.id ?? null, f: ui.get().floor });
  /** `shown`: the floors last opened; `mine`: the pick made for them, null before the first; `back`: the one before. */
  let opened: { shown: string; mine: ReturnType<typeof pick> | null; back: ReturnType<typeof pick> } | null = null;
  /** 2D: the floor each building of the route shows, and the path node that was worked out at. */
  let floors = new Map<Built, BuiltFloor>(), floorsAt = -1;

  /** Open or close them as the view now asks; true when they are to be placed again. */
  function update() {
    const mode = hooks.mode(), on = !!path && (mode === "follow" || (free(mode) && ui.get().topDown));
    if (on === !!opened) return false;
    if (on) return !!(opened = { shown: "", mine: null, back: pick() });
    const { mine, back } = opened!, now = pick();
    opened = null;
    if (mine && (now.b !== mine.b || now.f !== mine.f)) return campus.showFloor(now.f), hooks.showExteriors(), false; // the user picked another since: it stays
    hooks.select(back.b, false);
    if (back.f) hooks.showFloor(back.f);
    return false;
  }

  return {
    update,
    /** The route walked, null for none. */
    walk(nodes: NavNode[] | null) {
      path = nodes;
      floorsAt = -1;
      update();
    },
    get on() { return !!opened; },
    /** Place them again even if the walker's floor stays: 2D shows all of the route's buildings, 3D those near. */
    again: () => void (opened && (opened.shown = "")),
    /** The open buildings, for campus.showFloor: on 2D all the route's, at its floors; else those near, cut level with the walker. */
    also: (): Map<Built, BuiltFloor | undefined> =>
      !opened ? new Map() : ui.get().topDown ? floors : new Map([...hooks.near()].flatMap((id) => { const b = campus.get(id); return b ? [[b, undefined] as const] : []; })),
    /** The walker is at path node i. */
    place(i: number) {
      if (!opened || !path) return;
      const { floorId } = path[i], b = campus.buildingOf(floorId), flat = ui.get().topDown;
      if (flat && floorsAt !== i) {
        floorsAt = i;
        const at = routeFloors(path.map((n) => n.floorId), i, (id) => campus.floor(id) && campus.buildingOf(id)!.id);
        floors = new Map([...at].map(([o, id]) => [campus.get(o)!, campus.floor(id)!]));
      }
      const shown = [floorId, ...(flat ? [...floors.values()].map((f) => f.id) : [])].join();
      if (shown === opened.shown) return;
      opened.shown = shown;
      if (!b || campus.current !== b) hooks.select(b?.id ?? null, false);
      else hooks.showExteriors(false);
      if (b) hooks.showFloor(floorId);
      opened.mine = pick();
    },
  };
}
