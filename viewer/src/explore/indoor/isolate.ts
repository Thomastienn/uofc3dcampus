// Which plain floors of a building are drawn while some of it is opened. Apart from floor.ts, which loads only with the first opened floor.
import type { Built, BuiltFloor } from "../../campus/scene";

/** Per building with an opened floor shown: those floors, and which of its floors were on before. */
const isolated = new Map<Built, { on: Set<BuiltFloor>; was: boolean[] }>();
/** Draw only a building's opened floors, or all it had once none is. `f` of another building, whose hall stands there: none of them. */
export function isolate(b: Built, f: BuiltFloor, show: boolean) {
  const own = isolated.get(b) ?? { on: new Set(), was: b.floors.map((o) => o.group.visible) };
  if (show) own.on.add(f);
  else own.on.delete(f);
  if (own.on.size) isolated.set(b, own);
  else isolated.delete(b);
  b.floors.forEach((o, i) => { o.group.visible = own.was[i] && (!own.on.size || own.on.has(o)); });
}
