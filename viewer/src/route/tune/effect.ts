// What the user's preferences did to this route: the way they take against the way Best takes, in words.
import { minutes, type Pace } from "../prefs.ts";

export interface Way { meters: number; seconds: number; outside: number; stairs: number }

const OUTSIDE = 20; // metres outside not worth a word
const than = (d: number, more: string, less: string) => (d > 0 ? more : less);
/** "1 min longer than Best, 120 m less outside"; `same`: they are one way. */
export function against(way: Way, best: Way, same: boolean, pace: Pace): string {
  if (same) return "Same way as Best";
  const min = (w: Way) => minutes(w.meters, pace, w.seconds), t = min(way) - min(best), out = Math.round((way.outside - best.outside) / 10) * 10, up = way.stairs - best.stairs;
  const rest = [Math.abs(out) >= OUTSIDE && `${Math.abs(out)} m ${than(out, "more", "less")} outside`,
    up && `${Math.abs(up)} ${Math.abs(up) === 1 ? "floor" : "floors"} ${than(up, "more", "fewer")} by stairs`].filter(Boolean);
  return [t ? `${Math.abs(t)} min ${than(t, "longer", "shorter")} than Best` : "Same time as Best", ...(rest.length || t ? rest : ["another way"])].join(", ");
}
