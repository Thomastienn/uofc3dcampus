// A building's floors finished to be walked at eye level, for Explore (travel.ts) and a route's walk view (route/walkthrough/inside.ts).
import type { Built, BuiltFloor, CampusScene } from "../../campus/scene";
import { loadRoomFacts } from "../../campus/facts/facts";
import { typeLabel } from "../../campus/facts/roomFacts";
import type { walkClip } from "../../interior/walkClip";
import { drawn, navGraph } from "../../route/graphs";
import type { BoxProp } from "../../../../schema/floorplan";
import type { Door } from "../doors";
import { wellsOf } from "../stairs/wells";
import { lighting } from "../indoor/lighting";
import type { Opening } from "../indoor/walking/partitions";
import { tallSpaces } from "../indoor/tallData";
import type { toGpu } from "../indoor/toGpu";
import { roomsOf } from "../indoor/surfaces/looks";
import type { Finish } from "../indoor/surfaces/textures/finishes";
import { paced, type Pace } from "../../paced";

export type Access = { campus: CampusScene; clip: ReturnType<typeof walkClip>; fill(b: Built): Promise<void>; ready: ReturnType<typeof toGpu>;
  /** What the graphics setting asks of a floor built now. */
  finish(): Finish;
  /** Each floor's stair props, where stairs are walked (Explore). */
  stairs?(): Promise<(floorId: string) => BoxProp[]> };
const parts = (b: Built, f: BuiltFloor, { fill, stairs }: Access) =>
  Promise.all([import("../indoor/floor"), navGraph(b.id).then(drawn), lighting(f.id), tallSpaces(b.id), fill(b), loadRoomFacts(), partyWalls(), stairs?.().catch(() => undefined), roomsOf(f.id)]);
let party: Promise<Record<string, number[]>> | undefined;
/** Per floor its outer walls with another building right behind them (bake/linkPlans.ts). Without the file those have windows as the others. */
const partyWalls = () => party ??= fetch("/party_walls.json").then((r) => r.json()).catch(() => ({}));
/** What a floor is opened from. */
export type Parts = Awaited<ReturnType<typeof parts>>;

export function interiors(access: Access, doors: () => Door[]) {
  const { campus, clip, ready, finish } = access;
  return {
    load: (b: Built, f: BuiltFloor) => parts(b, f, access),
    /** Built in turns of the main thread and sent to the GPU, then shown. `ways`: more openings to cut in its walls. */
    open: async (b: Built, f: BuiltFloor, [{ openFloor }, graph, lights, spaces, , facts, party, stairs, rooms]: Parts, pace: Pace, ways?: Opening[]) => {
      const name = `floor ${f.id}`;
      const o = await paced(openFloor(b, f, graph, clip, lights, spaces, doors().filter((d) => d.floor === f.id), (code) => campus.get(code)?.name ?? code,
        (room) => typeLabel(facts?.rooms[`${b.id} ${room}`] ?? {}), ways, party[f.id], stairs ? wellsOf(graph, stairs) : [], { finish: finish(), rooms }), pace, name);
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
