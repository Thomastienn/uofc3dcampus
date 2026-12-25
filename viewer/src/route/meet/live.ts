// A meeting as the app holds it: where each person is, which of them holds this phone, and what the search (layer.ts) found. Gone when it
// closes: the link has it all (share.ts). Nothing is sent but by the user's own tap on Send.
import type { Spot, UIState } from "../../ui/store.ts";
import type { Meeting } from "./fairest.ts";
import { MAX_STARTS, meetQuery, noteMine, type KindId, type Start } from "./share.ts";

/** Each person's colour, on the map and in the rows, all readable under white: the route's orange first, never the position's blue. A number
 *  always stands with it. */
export const WHO = ["#c2410c", "#0f766e", "#7e22ce", "#be185d", "#475569"];

export interface MeetState {
  on: boolean;
  id: number;
  starts: Start[];
  /** Which start is this user's; null until they say. */
  me: number | null;
  /** What is asked for now: where the user is, or where person `ask` is, one past the last for one more; null when nothing is. */
  ask: "me" | number | null;
  /** Opened from a friend's link. lost: how many of its places are not in today's data. */
  linked: boolean;
  lost: number;
  kind: KindId;
  /** The place the link was sent with, until people or the kind change. */
  pick: string | null;
  /** What the others have is not this any more: sending it is the next step. */
  unsent: boolean;
  /** msg: why there is nothing to list. found: fairest first. picked: the one whose ways are drawn. passed: the link's pick is not among them. */
  busy: boolean; msg: string; found: Meeting<Spot>[]; picked: Meeting<Spot> | null; passed: boolean;
}
/** Other people: what was found for the ones before is no answer for them. */
const again = { pick: null, unsent: true, busy: true, msg: "", found: [], picked: null, passed: false };
const none: MeetState = { on: false, id: 0, starts: [], me: null, ask: null, linked: false, lost: 0, kind: "food", pick: null, unsent: false, busy: false, msg: "", found: [], picked: null, passed: false };
let state = none;
const subs = new Set<() => void>();
const set = (s: Partial<MeetState>) => {
  state = { ...state, ...s };
  for (const f of [...subs]) f();
};

/** The building whose card shows over Meet: one tapped or searched while it is open, until that closes. Not the building behind a place's card:
 *  closing that one goes back to Meet. `was`: the answer before this pick. */
export const cardOver = (was: string | null, { building, place, route }: Pick<UIState, "building" | "place" | "route">) =>
  building && !route && (!place || was === building.id) ? building.id : null;

export const meet = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** A new one: asks where the user is. */
  start: () => set({ ...none, on: true, id: Date.now(), ask: "me" }),
  /** A friend's link. me: the user's own start in it, null for someone who has not answered: they are asked, whatever else it holds. */
  join: (s: Pick<MeetState, "id" | "kind" | "starts" | "me" | "lost" | "pick" | "unsent">) => set({ ...none, on: true, linked: true, ...s, id: s.id || Date.now(), ask: s.me === null && s.starts.length < MAX_STARTS ? "me" : null }),
  close: () => void (state.on && set(none)),
  /** The answer to `ask`. */
  answer(at: Start) {
    const { ask, me, starts, id } = state, i = ask === "me" ? me ?? starts.length : ask;
    if (i === null || i >= MAX_STARTS) return;
    if (ask === "me") noteMine(id, at);
    set({ starts: [...starts.slice(0, i), at, ...starts.slice(i + 1)], ...(ask === "me" && { me: i }), ask: null, ...again });
  },
  /** The user is one of those in the link, on a phone or browser that does not know it. */
  iAm: (i: number) => (noteMine(state.id, state.starts[i]), set({ me: i, ask: null })),
  setAsk: (ask: MeetState["ask"]) => set({ ask }),
  /** Leaves the question: back to the answer, or out where there is none yet. */
  skip: () => (state.me === null && state.starts.length < 2 ? meet.close() : set({ ask: null })),
  remove: (i: number) => set({ starts: state.starts.filter((_, k) => k !== i), me: state.me === null || state.me === i ? null : state.me - +(i < state.me), ask: null, ...again }),
  setKind: (kind: KindId) => set({ kind, pick: null, unsent: true }),
  choose: (picked: Meeting<Spot>) => set({ picked, pick: null, passed: false, unsent: true }),
  sent: () => set({ unsent: false, passed: false }),
  query: () => meetQuery({ ...state, pick: state.starts.length > 1 ? state.picked?.place ?? null : null }),
  /** The search's word (layer.ts). */
  say: (s: Pick<MeetState, "busy" | "msg" | "found" | "picked"> & Partial<Pick<MeetState, "passed">>) => set(s),
};
