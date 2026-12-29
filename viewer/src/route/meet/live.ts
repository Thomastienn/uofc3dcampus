// A meeting as this phone holds it: the room's latest news (room.ts: where everyone is, what to meet at, the place), whether the user shares
// in it, and what the search (layer.ts) found. Nothing is sent before their own tap on Share my location, and closing Meet stops it.
import { actions, type Spot, type UIState } from "../../ui/store.ts";
import { beacon, whereNow } from "./beacon.ts";
import type { Meeting } from "./fairest.ts";
import { left, mine, myName, noteMine, noteName, secret } from "./share.ts";
import { line, type Line } from "./room/socket.ts";
import { FULL, KINDS, type At, type KindId, type News, type Someone } from "./room/talk.ts";

/** Each person's colour by their number, on the map and in the rows, all readable under white: the route's orange first, never the position's
 *  blue. Their name or number always stands with it. */
const WHO = ["#c2410c", "#0f766e", "#7e22ce", "#be185d", "#4d7c0f", "#475569", "#92400e", "#1f2937"];
export const colour = (n: number) => WHO[(n - 1) % WHO.length];

export interface MeetState {
  on: boolean;
  /** "" until the user has started one by sharing. */
  id: string;
  /** Null until the room has answered. skew: its clock less this one's, ms. */
  news: News | null; skew: number;
  /** No line to the room right now: what shows is the last it said. */
  lost: boolean;
  /** Why there is no meeting: it is over, or there is no room for one more phone. */
  ended: "" | "over" | "full";
  /** "Share my location" is being asked. */
  ask: boolean;
  sharing: boolean;
  /** The user has stopped, and the room has not said yet that they are out: with no line, the others still see where they were. */
  leaving: boolean;
  /** There was no place for the user among those who share. */
  full: boolean;
  /** msg: why there is nothing to list. found: fairest first. who: whose walks each holds, by number. picked: the one all of them go to. there: who is at it. */
  busy: boolean; msg: string; found: Meeting<Spot>[]; who: number[]; there: number[]; picked: Meeting<Spot> | null;
  /** The place the user asked the way to (spotKey), to tell them when it is another. */
  went: string | null;
}
const none: MeetState = { on: false, id: "", news: null, skew: 0, lost: false, ended: "", ask: false, sharing: false, leaving: false, full: false, busy: false, msg: "", found: [], who: [], there: [], picked: null, went: null };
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

/** ms without a word: a phone that shares speaks every 20 s, so it is locked, in another app or out of reach. */
const SILENT = 50_000;
/** Whole minutes since someone was last heard of; 0 while they are live. */
export function silent(p: Someone, { skew }: Pick<MeetState, "skew">, now = Date.now()): number {
  const ms = now + skew - p.at;
  return ms < SILENT ? 0 : Math.max(1, Math.round(ms / 60_000));
}

/** A line to a room. out: the key of the user's part there once they stopped: said again after every drop, on a line of its own if Meet is
 *  closed, until the room has taken them out. */
interface Call { line: Line; out: string }
let call: Call | null = null, stopBeacon = () => {}, ticking: ReturnType<typeof setInterval> | undefined, key = "", still: At | null = null;
const leave = (c: Call, out: string) => ((c.out = out), c.line.send({ t: "out", key: out }));
/** out: the key to be taken out of the room, if the user is in it. */
function hangUp(out = "") {
  stopBeacon();
  clearInterval(ticking);
  if (call && out) leave(call, out);
  else if (!call?.out) call?.line.close();
  call = null;
}
/** Tell the room who and where the user is, now and after each time the line was down. */
const say = () => state.sharing && call?.line.send({ t: "in", key, name: myName(), pos: still ?? whereNow() });
function dial(id: string, fresh: KindId | null) {
  const c: Call = (call = { out: "", line: line(id, fresh, {
    open() {
      if (c.out) leave(c, c.out);
      if (c === call) say();
    },
    news(news) {
      if (news.said === "left") c.out = "";
      if (c !== call) return void (c.out || c.line.close());
      const full = news.said === "full";
      if (news.you === null && !full) say(); // another tab of theirs took them out, and this one still shares
      if (full) stopBeacon();
      if (state.sharing) noteMine(full ? null : { id, key, until: news.until, still });
      set({ news, skew: news.now - Date.now(), lost: false, leaving: !!c.out, ...(full && { full, sharing: false }) });
    },
    lost: () => c === call && set({ lost: true }),
    over(code) {
      if (c !== call) return;
      hangUp();
      if (state.sharing) noteMine(null);
      set({ ended: code === FULL ? "full" : "over", sharing: false, leaving: false, ask: false, lost: false });
    },
  }) });
  ticking = setInterval(() => set({}), 10_000); // "last seen 2 min ago" goes on when nobody says anything
}
function send() {
  stopBeacon();
  stopBeacon = beacon(still, (pos) => call?.line.send({ t: "at", pos }));
}
/** The key of the user's part in the meeting that is open, "" when they have none. */
const part = () => { const m = mine(); return state.sharing ? key : m && m.id === state.id ? m.key : ""; };

export const meet = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** A new one, or the one the user is still in. Its room is made when they share. */
  start() {
    if (state.id && !state.ended) return;
    const m = mine();
    if (m) return meet.join(m.id);
    hangUp();
    set({ ...none, on: true, ask: true });
  },
  /** A meeting's link. A page that was reloaded goes on sharing; anyone else is asked, also the same person in a new tab. */
  join(id: string) {
    if (id && state.id === id && !state.ended) return;
    hangUp(part());
    if (!id) return set({ ...none, on: true, ended: "over" });
    const m = mine(), same = m?.id === id, back = same && left() === id;
    (key = same ? m.key : ""), (still = back ? m.still : null);
    set({ ...none, on: true, id, sharing: back, ask: !back });
    dial(id, null);
    if (!back) return;
    if (!still) actions.findMe();
    send();
  },
  /** Ends the user's part: the others no longer see them. */
  close() {
    if (!state.on) return;
    const out = part();
    if (out) noteMine(null);
    hangUp(out);
    key = "";
    set(none);
  },
  /** Share from now on: where the phone is, or `at`, a place picked by hand. */
  share(name: string, at: At | null = null) {
    noteName(name);
    still = at;
    key ||= call?.out || secret(); // stopped with no line, and back: the same person, or the first would stay
    set({ sharing: true, full: false, ask: false });
    if (call) say();
    else {
      const id = secret();
      set({ id });
      dial(id, KINDS[0].id);
    }
    send();
  },
  /** Stop sharing, and watch the others only. */
  stop() {
    if (!state.sharing || !call) return;
    stopBeacon();
    noteMine(null);
    set({ sharing: false, leaving: true });
    leave(call, key);
    key = "";
  },
  setAsk: (ask: boolean) => (ask || state.id ? set({ ask }) : meet.close()),
  setKind: (kind: KindId) => call?.line.send({ t: "kind", kind }),
  /** The place, for all of them. hand: the user's own pick, not the search's for `rev`. */
  pick: (pick: string, rev: number, hand: boolean) => call?.line.send({ t: "pick", pick, rev, hand }),
  went: (went: string | null) => set({ went }),
  /** The room is told where this phone is as it moves, not of a place picked by hand. */
  tracking: () => state.sharing && !still,
  /** The search's word (layer.ts). */
  say: (s: Pick<MeetState, "busy" | "msg" | "found" | "picked" | "who" | "there">) => set(s),
};
