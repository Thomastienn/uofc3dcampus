// A building's floors finished to be walked at eye level, for Explore (travel.ts) and a route's walk view (route/walkthrough/inside.ts).
import type { Built, BuiltFloor, CampusScene } from "../campus/scene";
import { loadRoomFacts } from "../campus/facts/facts";
import { typeLabel } from "../campus/facts/roomFacts";
import type { walkClip } from "../interior/walkClip";
import { drawn, navGraph } from "../route/graphs";
import type { Door } from "./doors";
import { lighting } from "./indoor/lighting";
import type { Opening } from "./indoor/partitions";
import { tallSpaces } from "./indoor/tallData";
import type { toGpu } from "./indoor/toGpu";
import { paced, type Pace } from "../paced";

export type Access = { campus: CampusScene; clip: ReturnType<typeof walkClip>; fill(b: Built): Promise<void>; ready: ReturnType<typeof toGpu> };
const parts = (b: Built, f: BuiltFloor, fill: Access["fill"]) =>
  Promise.all([import("./indoor/floor"), navGraph(b.id).then(drawn), lighting(f.id), tallSpaces(b.id), fill(b), loadRoomFacts()]);
/** What a floor is opened from. */
export type Parts = Awaited<ReturnType<typeof parts>>;

export function interiors({ campus, clip, fill, ready }: Access, doors: () => Door[]) {
  return {
    load: (b: Built, f: BuiltFloor) => parts(b, f, fill),
    /** Built in turns of the main thread and sent to the GPU, then shown. `ways`: more openings to cut in its walls. */
    open: async (b: Built, f: BuiltFloor, [{ openFloor }, graph, lights, spaces, , facts]: Parts, pace: Pace, ways?: Opening[]) => {
      const name = `floor ${f.id}`;
      const o = await paced(openFloor(b, f, graph, clip, lights, spaces, doors().filter((d) => d.floor === f.id), (code) => campus.get(code)?.name ?? code,
        (room) => typeLabel(facts?.rooms[`${b.id} ${room}`] ?? {}), ways), pace, name);
      o.show(false);
      try {
        await ready(f.group, pace, name);
      } catch (e) {
        o.dispose();
        throw e;
      }
      o.show(true);
      return o;
    },
  };
}
