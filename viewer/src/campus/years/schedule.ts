// When the playback (play.ts) shows each past year, and when each building goes up before its year comes. Pure. The sources give the year
// a building was completed and nothing of its construction: how long one takes here is the animation's, the same for all.
import { completedIn, FIRST_YEAR, type Named } from "./years.ts";
import type { Facts } from "../facts/facts.ts";

/** How long one building takes, ms: about three busy years, so many go up at once. */
export const BUILD = 3600;
/** How long a year that completes `n` buildings shows, ms; one with none passes quickly. */
export const stay = (n: number) => (n ? 700 + 130 * n : 200);
/** Two buildings of one year end this far apart, ms. */
const APART = 130;

/** One building going up: `from` and `to` in ms of the playback, `year` the one it is completed in. */
export interface Work { code: string; year: number; from: number; to: number }
/** at: when year `first + i` comes. end: today's turn. */
export interface Schedule { first: number; at: number[]; works: Work[]; end: number }

/** The playback from the year `from` up to the year before `today`, and what is completed in today's own. `build` 0: nothing goes up, it stands when its year comes.
 *  From FIRST_YEAR its own buildings go up too; from a later one they stand. The first year waits until the earliest building has its whole time. */
export function schedule(from: number, today: number, facts: Facts, names: Named[], build = BUILD): Schedule {
  const at: number[] = [], works: Work[] = [];
  let t = 0;
  for (let year = from; year <= today; year++) {
    const done = year > from || from === FIRST_YEAR ? completedIn(year, facts, names) : [];
    at.push(t);
    done.forEach(({ id }, i) => works.push({ code: id, year, from: t + i * APART - build, to: t + i * APART }));
    if (year < today || done.length) t += stay(done.length);
  }
  const wait = Math.max(0, ...works.map((w) => -w.from));
  return {
    first: from, at: at.map((a, i) => (i ? a + wait : 0)), end: t + wait,
    works: works.map((w) => ({ ...w, from: w.from + wait, to: w.to + wait })),
  };
}

/** The year shown at `t`. */
export const yearAt = ({ first, at }: Schedule, t: number) => first + at.filter((a) => a <= t).length - 1;
/** What is not finished at `t` though its site or its year is there: how far each is, 0..1. */
export const under = ({ works, first, at }: Schedule, t: number) =>
  new Map(works.filter((w) => t < w.to && (t >= w.from || t >= at[w.year - first])).map((w) => [w.code, Math.max(0, (t - w.from) / (w.to - w.from))]));
