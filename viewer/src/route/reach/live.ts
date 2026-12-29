// The reach map as the app holds it: where its walks start, how many minutes are shown, and what the search (layer.ts) found.
import type { Spot } from "../../ui/store";

/** Minutes up to `to`, from the band before, and their colour: far is light, so it also reads without colour vision. Not the
 *  route's orange, the position's blue or OpenStreetMap's violet. */
export const BANDS = [{ to: 2, color: "#2b0a3d" }, { to: 5, color: "#a11468" }, { to: 10, color: "#e8407f" }, { to: 15, color: "#ff8fa8" }, { to: 20, color: "#ffc9c4" }];
export const REACH_MAX = BANDS[BANDS.length - 1].to;
/** The slider at first; a link leaves it out (camera/link.ts). */
export const REACH_START = 10;

/** from: null while closed. max: the slider. msg: why there is nothing to show. buildings: when each is first got into, in
 *  minutes, soonest first. */
export interface ReachState { from: Spot | null; max: number; busy: boolean; msg: string; buildings: number[] }
let state: ReachState = { from: null, max: REACH_START, busy: false, msg: "", buildings: [] };
const subs = new Set<() => void>();
const set = (s: Partial<ReachState>) => {
  state = { ...state, ...s };
  for (const f of [...subs]) f();
};

export const reach = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** Walks from here: opens the reach map, or moves its start. */
  open: (from: Spot) => set({ from }),
  close: () => void (state.from && set({ from: null })),
  setMax: (max: number) => set({ max }),
  /** The search's word (layer.ts). */
  say: (s: Pick<ReachState, "busy" | "msg" | "buildings">) => set(s),
};
