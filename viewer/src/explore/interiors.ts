// A building's floors finished to be walked at eye level, for Explore (travel.ts) and a route's walk view (route/walkthrough/inside.ts).
import type { Built, BuiltFloor, CampusScene } from "../campus/scene";
import { loadRoomFacts } from "../campus/facts/facts";
import { typeLabel } from "../campus/facts/roomFacts";
import type { walkClip } from "../interior/walkClip";
import { drawn, navGraph } from "../route/graphs";
import type { BoxProp } from "../../../schema/floorplan";
import type { Door } from "./doors";
import { wellsOf } from "./stairs/wells";
import { lighting } from "./indoor/lighting";
import type { Opening } from "./indoor/partitions";
import { tallSpaces } from "./indoor/tallData";

export type Access = { campus: CampusScene; clip: ReturnType<typeof walkClip>; fill(b: Built): Promise<void>;
  /** Each floor's stair props, where stairs are walked (Explore). */
  stairs?(): Promise<(floorId: string) => BoxProp[]> };
const parts = (b: Built, f: BuiltFloor, { fill, stairs }: Access) =>
  Promise.all([import("./indoor/floor"), navGraph(b.id).then(drawn), lighting(f.id), tallSpaces(b.id), fill(b), loadRoomFacts(), stairs?.().catch(() => undefined)]);
/** What a floor is opened from. */
export type Parts = Awaited<ReturnType<typeof parts>>;

export function interiors(access: Access, doors: () => Door[]) {
  const { campus, clip } = access;
  return {
    load: (b: Built, f: BuiltFloor) => parts(b, f, access),
    /** `ways`: more openings to cut in its walls. */
    open: async (b: Built, f: BuiltFloor, [{ openFloor, climbed }, graph, lights, spaces, , facts, stairs]: Parts, ways?: Opening[]) =>
      openFloor(b, f, graph, clip, lights, spaces, doors().filter((d) => d.floor === f.id), (code) => campus.get(code)?.name ?? code,
        (room) => typeLabel(facts?.rooms[`${b.id} ${room}`] ?? {}), ways, stairs ? wellsOf(graph, (id) => stairs(id).map((p) => climbed(b.id, p))) : []),
  };
}
