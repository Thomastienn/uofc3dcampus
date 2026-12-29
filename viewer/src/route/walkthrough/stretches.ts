// A route as stretches outside and inside with its stairs and elevators between them, in walking order, for the strip on the
// route card (WayStrip.tsx). Read off the route's steps, so it says no more than they do.
import type { Step } from "../steps.ts";

export type Stretch = { kind: "outside" | "inside"; meters: number } | { kind: "stair" | "elevator"; down: boolean };

/** px: the strip on a narrow phone, a stair or elevator's mark on it with its gap, and the least a stretch shows its metres in (route.css). */
const STRIP = 288, MARK = 30, METRES = 60;
/** The strip itself says how much is outside: all of it is one stretch, with room for its metres. */
export function saysOutside(parts: Stretch[]) {
  const long = parts.filter((x) => "meters" in x), out = long.filter((x) => x.kind === "outside");
  const room = STRIP - MARK * (parts.length - long.length), all = long.reduce((m, x) => m + x.meters, 0);
  return out.length === 1 && (out[0].meters / all) * room > METRES;
}

/** `cum`: metres along the walk at each node, which the steps count by. It counts storey heights too, so the lengths are scaled to the
 *  route's own `meters` and how many of them are `outside`. */
export function stretches(steps: Step[], cum: number[], meters: number, outside: number): Stretch[] {
  const first = steps.find((x) => x.kind === "leave" || x.kind === "enter" || x.kind === "walk")?.kind;
  let out = first ? first !== "leave" : outside > meters / 2, at = 0;
  const all: Stretch[] = [];
  const to = (m: number) => {
    if (m > at) all.push({ kind: out ? "outside" : "inside", meters: m - at });
    at = Math.max(at, m);
  };
  for (const x of steps) {
    if (x.kind === "leave") to(cum[x.i]), (out = true);
    else if (x.kind === "enter") to(cum[x.i]), (out = false);
    else if (x.kind === "through" && out) to(cum[x.i]), (out = false), to(cum[x.end]), (out = true); // in by one door and out by another
    else if (x.kind === "stair" || x.kind === "elevator") to(cum[x.i]), all.push({ kind: x.kind, down: !!x.down }), (at = Math.max(at, cum[x.end]));
  }
  to(cum.at(-1) ?? 0);
  const sum = (kind: string) => all.reduce((m, x) => ("meters" in x && x.kind === kind ? m + x.meters : m), 0);
  const scale = { outside: outside / (sum("outside") || 1), inside: (meters - outside) / (sum("inside") || 1) };
  // under a metre is a doorstep: no stretch to see
  return all.map((x) => ("meters" in x ? { ...x, meters: x.meters * scale[x.kind] } : x)).filter((x) => !("meters" in x) || x.meters >= 1);
}
