// Which step of a route is read aloud now: each once, 20 m ahead, and only where the walker is. A step jumped past is left out, never
// caught up on. Pure (no voice, no clock) so it can be tested; voice.ts asks it on each move.
import { stepAt, type Step } from "../steps.ts";
import { spoken } from "./words.ts";

/** m before a step it is read. At a walk that is 14 s, longer than the longest sentence. */
const LEAD = 20;
/** m before its place an arrival is said: "you have arrived" must be true. The walk is over there too (walkthrough/follow.ts). */
export const THERE = 5;
/** m after its start a step is still worth reading, for a walker put there by a jump. */
const LATE = 10;
/** m back along the route that count as going back, so the steps from there are read again. GPS jumps about as far as BACK_GPS by itself. */
const BACK = 5, BACK_GPS = 40;

/** Where the walker is (ui.walk): metres along the walk, metres at each node, its building ("" outside), and whether GPS put them there. */
export interface Spot { s: number; cum: number[]; b: string; live: boolean }

const lower = (text: string) => text[0].toLowerCase() + text.slice(1);

export function teller() {
  let steps: Step[] | null = null;
  /** The last step read, and the farthest the walker got. */
  let said = -1, far = 0;
  /** The last step read of the route before this one: found again under way, a route often starts with the same step. */
  let last = "", before = "";
  return {
    /** The walk ended: the next one starts afresh. */
    reset: () => void ((steps = null), (said = -1), (far = 0), (last = before = "")),
    /** What to read now, or null. */
    due(of: Step[], { s, cum, b, live }: Spot, names: ReadonlyMap<string, string>): string | null {
      if (of !== steps) (steps = of), (said = -1), (far = 0), (before = last);
      if (s < far - (live ? BACK_GPS : BACK)) (said = Math.min(said, of.filter((x) => cum[x.i] < s - 1).length - 1)), (far = s);
      far = Math.max(far, s);
      const ahead = (k: number) => cum[of[k].i] - s, { now, next } = stepAt(of, cum, s);
      const k = now > said && now !== next && ahead(now) > -LATE ? now : next;
      if (k <= said || ahead(k) > (of[k].kind === "arrive" ? THERE : LEAD)) return null; // next is -1 past the last step
      said = k;
      const was = before;
      before = "";
      last = of[k].text;
      if (was === last) return null;
      const text = spoken(of[k], names);
      if (of[k].kind === "arrive") return text;
      // a step that is due as soon as this one starts would cut it off: both in one sentence
      const then = of[k + 1], both = then && then.kind !== "arrive" && cum[then.i] - cum[of[k].i] <= LEAD;
      if (both) (said = k + 1), (last = then.text);
      const m = Math.round(ahead(k) / 10) * 10, lead = m < 10 ? "" : b ? "Ahead, " : `In ${m} metres, `; // inside, where the walker is is a guess
      return `${lead ? lead + lower(text) : text}${both ? `, then ${lower(spoken(then, names))}` : ""}`;
    },
  };
}
