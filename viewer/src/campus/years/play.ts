// Plays the past years from 1960 to today: one year after the other on the map, each new building rising in the year it was completed
// (rise.ts), quickly through the years with none. Starts only when asked (YearSlider.tsx), and does nothing until then.
import { reach } from "../../route/reach/live.ts";
import { ui } from "../../ui/store.ts";
import { setYear, THIS_YEAR } from "./past.ts";
import { completedIn, FIRST_YEAR } from "./years.ts";

/** How long a year that completed `n` buildings stays, ms: time to read their names. About 37 s from 1960 to today. */
export const stay = (n: number) => (n ? 800 + 150 * n : 110);

/** done: it reached today, and the card stays to play it again. fresh: the buildings completed last, named on the map. */
export interface Play { status: "off" | "playing" | "paused" | "done"; fresh: string[] }
const OFF: Play = { status: "off", fresh: [] };
let state = OFF, year = FIRST_YEAR, timer: ReturnType<typeof setTimeout> | undefined, stepping = false;
const subs = new Set<() => void>();
const set = (s: Play) => {
  state = s;
  for (const f of [...subs]) f();
};

/** What moves the buildings (rise.ts). up: lift these from the ground, once the year shows them. stand: put them all in place now. */
let rise = { up: (_codes: string[]) => {}, stand: () => {} };
export const onRise = (r: typeof rise) => void (rise = r);

function halt() {
  clearTimeout(timer);
  rise.stand();
}
function stop() {
  if (state.status === "off") return;
  halt();
  set(OFF);
}
/** The map shows another year than the playback left it at: the slider, Back to today, a route or another view took over. */
const taken = () => { const s = ui.get(); return state.status === "done" ? s.year !== null || !!s.route || !!s.explore : s.year !== year; };

function step(to: number) {
  const { facts, buildings } = ui.get(), done = completedIn(to, facts!, buildings).map((b) => b.id), last = to >= THIS_YEAR;
  halt();
  year = to;
  stepping = true;
  if (done.length) rise.up(done);
  set({ status: last ? "done" : "playing", fresh: done.length || last ? done : state.fresh });
  void setYear(last ? null : to, !last);
  stepping = false;
  if (taken()) return stop();
  if (!last) timer = setTimeout(() => step(to + 1), stay(done.length));
}
function pause() {
  if (state.status !== "playing") return;
  halt();
  set({ ...state, status: "paused" });
  void setYear(year); // its counted cars
}

export const play = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** Goes on from the year shown; from the first one, when none is left or it ended. */
  start() {
    const { facts, year: at } = ui.get();
    if (!facts || state.status === "playing") return;
    step(state.status !== "paused" && (at === null || at === FIRST_YEAR || at >= THIS_YEAR - 1) ? FIRST_YEAR : at! + 1);
  },
  pause,
  stop,
};

ui.subscribe(() => { if (state.status !== "off" && !stepping && taken()) stop(); });
reach.subscribe(() => { if (state.status === "done" && reach.get().from) stop(); });
globalThis.document?.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
