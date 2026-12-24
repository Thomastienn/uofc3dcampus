// The sun map as the app holds it: the day and time shown, and what layer.ts worked out for them. The card (SunCard.tsx) reads and sets it.
import type { PoiRef } from "../../../ui/store.ts";
import { light, moved, type Day, type Light } from "./day.ts";

/** A bench or outdoor seat near the middle of the map or you. m: how far; say: how long its sun lasts, or how much it gets. */
export interface Seat { spot: PoiRef; m: number; say: string }
/** day: what the slider and the hours are of; at: the moment shown (ms since 1970); view: that moment, or the whole day's hours;
 *  busy: the first picture, or the day's hours, are not in yet; msg: why there is none. seats: `sunny` of `of` in the sun, the nearest of
 *  them; null until worked out. */
export interface SunState { day: Day | null; light: Light; at: number; view: "now" | "day"; busy: boolean; msg: string; seats: { sunny: number; of: number; near: Seat[] } | null }
let state: SunState = { day: null, light: { rise: 0, set: 1 }, at: 0, view: "now", busy: true, msg: "", seats: null };
const subs = new Set<() => void>();
const set = (s: Partial<SunState>) => {
  state = { ...state, ...s };
  for (const f of [...subs]) f();
};

export const sunMap = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  setDay: (day: Day, at = moved(state.at, day.date)) => set({ day, light: light(day.date), at }),
  setAt: (at: number) => set({ at: Math.min(state.light.set, Math.max(state.light.rise, at)) }),
  setView: (view: SunState["view"]) => set({ view }),
  /** What layer.ts has to say. */
  say: (s: Partial<Pick<SunState, "busy" | "msg" | "seats">>) => set(s),
};
