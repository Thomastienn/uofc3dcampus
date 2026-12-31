// Plays the past years from 1960 to today: the year counts up on the map while buildings go up for the year they were completed in
// (schedule.ts says when, sites.ts draws them). Starts only when asked (YearSlider.tsx), and does nothing until then.
import { reach } from "../../route/reach/live.ts";
import { ui } from "../../ui/store.ts";
import { came, finished, gone, setWorks, setYear, THIS_YEAR } from "./past.ts";
import { BUILD, schedule, under, yearAt, type Schedule } from "./schedule.ts";
import { FIRST_YEAR } from "./years.ts";

/** How long a building just finished is marked on the map, ms. */
const NAMED = 2200;
/** The longest step of the playback's clock, ms: after a slow frame it goes on where it was. */
const STEP = 60;

/** done: it reached today, and the card stays to play it again. fresh: the buildings finished last, marked on the map. */
export interface Play { status: "off" | "playing" | "paused" | "done"; fresh: string[] }
const OFF: Play = { status: "off", fresh: [] };
let state = OFF, plan: Schedule | null = null, year = FIRST_YEAR, t = 0, frame = 0, stepping = false, going: ReadonlyMap<string, number> = new Map();
const subs = new Set<() => void>();
function set(s: Play) {
  if (s.status === state.status && s.fresh.join() === state.fresh.join()) return;
  state = s;
  for (const f of [...subs]) f();
}

/** What draws the sites (sites.ts). plan: what will go up, to get ready. show: how far each is now, 0..1; none: every site gone. */
let site = { plan: (_: Schedule) => {}, show: (_: ReadonlyMap<string, number>) => {} };
export const onSites = (s: typeof site) => void (site = s);
const still = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Every site goes: what is not completed by the year shown is not there, the rest stands. */
function halt() {
  cancelAnimationFrame(frame);
  if (going.size) works(new Map(), finished);
}
/** What is going up now; `tell`: calls who shows the finished ones. */
function works(now: Map<string, number>, tell: () => void) {
  setWorks((going = now));
  site.show(now); // first: what tell() sets off may end the playback
  tell();
}
function stop() {
  if (state.status === "off") return;
  halt();
  set(OFF);
}
/** The map shows another year than the playback left it at: the slider, Back to today, a route or another view took over. */
const taken = () => { const s = ui.get(); return state.status === "done" || year >= THIS_YEAR ? s.year !== null || !!s.route || !!s.explore : s.year !== year; };

function show() {
  const p = plan!, y = yearAt(p, t), last = t >= p.end, on = last || y >= THIS_YEAR ? null : y, now = under(p, t), done = [...going.keys()].some((c) => !now.has(c));
  stepping = true;
  works(now, () => (y !== year || last ? void setYear(on, !last) : done && finished()));
  year = y;
  stepping = false;
  if (ui.get().year !== on) return stop();
  set({ status: last ? "done" : "playing", fresh: last ? [] : p.works.filter((w) => t >= w.to && t < w.to + NAMED).map((w) => w.code) });
}
function run() {
  let was = performance.now();
  const next = (now: number) => {
    t += Math.min(STEP, Math.max(0, now - was));
    was = now;
    show();
    if (state.status === "playing") frame = requestAnimationFrame(next);
  };
  frame = requestAnimationFrame(next);
}
function pause() {
  if (state.status !== "playing" || year >= THIS_YEAR) return; // today is no past year to rest on
  halt();
  set({ status: "paused", fresh: [] });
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
    const { facts, buildings, models, year: at } = ui.get();
    if (!facts || state.status === "playing") return;
    const again = state.status !== "paused" && (at === null || at >= THIS_YEAR - 1), from = again ? FIRST_YEAR : at!;
    plan = schedule(from, THIS_YEAR, facts, buildings, still() || !models.buildings ? 0 : BUILD);
    site.plan(plan);
    (t = 0), (year = from);
    state = { status: "playing", fresh: [] };
    stepping = true;
    void setYear(from, true);
    stepping = false;
    works(under(plan, 0), finished); // 1960's own buildings, which stood a moment ago
    show();
    for (const f of [...subs]) f();
    if (state.status === "playing") run();
  },
  pause,
  stop,
};

/** Not there yet in the year the map rests on: its footprint and its tag stand for it, with the year it came. While the years play it rises there. */
export const later = (code: string) => state.status !== "playing" && gone(code);
/** Completed in the year the map rests on, or a moment ago while the years play: its tag stands out. */
export const fresh = (code: string) => (state.status === "playing" ? state.fresh.includes(code) : ui.get().year !== null && came(code) === ui.get().year);

let open = false;
ui.subscribe(() => {
  const was = open;
  open = !!(ui.get().building || ui.get().place);
  if (state.status !== "off" && !stepping && taken()) stop();
  else if (open && !was) pause(); // they look at a building or place: the years wait
});
reach.subscribe(() => { if (state.status === "done" && reach.get().from) stop(); });
globalThis.document?.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
