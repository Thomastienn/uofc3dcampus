// A meeting as the app holds it: who starts where, the kind of place, and what the search (layer.ts) found. Kept when the panel closes, so
// opening it again goes on with the same people; never saved or sent: a link is made only when the user shares it (share.ts).
import type { BuildingRef, Hit, Spot } from "../../ui/store.ts";
import type { Meeting } from "./fairest.ts";
import { MAX_STARTS, type KindId } from "./share.ts";

/** Each person's colour, on the map and in the rows, all readable under white: the route's orange first, never the position's blue. A number
 *  always stands with it. */
export const WHO = ["#c2410c", "#0f766e", "#7e22ce", "#be185d", "#475569"];

/** msg: why there is nothing to list. found: fairest first. picked: the one whose routes are drawn. */
export interface MeetState { on: boolean; starts: (Hit | BuildingRef)[]; kind: KindId; busy: boolean; msg: string; found: Meeting<Spot>[]; picked: Meeting<Spot> | null }
let state: MeetState = { on: false, starts: [], kind: "food", busy: false, msg: "", found: [], picked: null };
const subs = new Set<() => void>();
const set = (s: Partial<MeetState>) => {
  state = { ...state, ...s };
  for (const f of [...subs]) f();
};

export const meet = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** Opens it, on a link's starts and kind when given, else as it was left. */
  open: (s: Partial<Pick<MeetState, "starts" | "kind">> = {}) => set({ on: true, ...s }),
  close: () => void (state.on && set({ on: false })),
  add: (h: Hit | BuildingRef) => void (state.starts.length < MAX_STARTS && set({ starts: [...state.starts, h] })),
  remove: (i: number) => set({ starts: state.starts.filter((_, k) => k !== i) }),
  setKind: (kind: KindId) => set({ kind }),
  pick: (picked: Meeting<Spot>) => set({ picked }),
  /** The search's word (layer.ts). */
  say: (s: Pick<MeetState, "busy" | "msg" | "found" | "picked">) => set(s),
};
