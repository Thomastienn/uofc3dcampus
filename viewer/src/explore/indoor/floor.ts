import type { NavGraph } from "../../../../schema/floorplan";
import type { Built, BuiltFloor } from "../../campus/scene";
import type { walkClip } from "../../interior/walkClip";
import type { Point } from "../motion";
import { locationOf } from "../places";
import { decorate } from "./decor";
import { navigation } from "./navigation";
import { landscape } from "./landscape";
import type { Fixture } from "./lighting";

/** Keep the map selection intact. Isolate just this storey, including in buildings with overlapping mezzanines. */
export function openFloor(b: Built, f: BuiltFloor, graph: NavGraph, clip: ReturnType<typeof walkClip>, lights: Fixture[], target?: Point, label?: string) {
  const nav = navigation(f, graph);
  const start = nav.land(target, label);
  const finish = decorate(f, graph, lights);
  const view = f.y >= 0 ? landscape(b, f) : null;
  const hide = [
    ...b.floors.filter((o) => o !== f).map((o) => o.group),
    ...f.group.children.filter((o) => o.name === "line" || o.name === "fill"),
  ].filter((o) => o.visible);
  for (const o of hide) o.visible = false;
  clip.facade(f);
  return {
    b, f, nav, start, location: locationOf(b, f, label),
    dispose() {
      clip.door([], null);
      clip.facade(undefined);
      finish.dispose();
      view?.dispose();
      for (const o of hide) o.visible = true;
    },
  };
}
