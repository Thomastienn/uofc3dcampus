// A route as stretches outside and inside with its stairs and elevators between them, in walking order, for the strip on the
// route card (WayStrip.tsx). Read off the route's steps, so it says no more than they do.
import type { Step } from "../steps.ts";

export type Stretch = { kind: "outside" | "inside"; meters: number } | { kind: "stair" | "elevator"; down: boolean };

/** px: the strip on a narrow phone, a stair or elevator's mark on it with its gap, and what "300 m outside" takes with its icon. */
const STRIP = 288, MARK = 30, WORDS = 112;
/** The strip itself says how much is outside: all of it is one stretch beside some inside, with room for the words. */
export function saysOutside(parts: Stretch[]) {
  const long = parts.filter((x) => "meters" in x), out = long.filter((x) => x.kind === "outside");
  const room = STRIP - MARK * (parts.length - long.length), all = long.reduce((m, x) => m + x.meters, 0);
  return out.length === 1 && long.length > 1 && (out[0].meters / all) * room > WORDS;
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** What the way is like, for someone deciding, without what the strip says: "Inside all the way, 1 floor down by stairs". `stairs`: floors, up and down. */
export function waySay(parts: Stretch[], { meters, outside, stairs, icy }: { meters: number; outside: number; stairs: number; icy: boolean }): string {
  const ice = icy ? ", icy" : "", by = parts.flatMap((x) => (x.kind === "stair" ? [x.down] : [])), lifts = parts.filter((x) => x.kind === "elevator").length;
  const out = outside < 1 ? "Inside all the way" : meters - outside < 1 ? `Outside all the way${ice}` : !saysOutside(parts) && `${Math.round(outside)} m outside${ice}`;
  const way = !by.length || new Set(by).size > 1 ? "" : by[0] ? " down" : " up";
  return [out, stairs > 0 && `${plural(stairs, "floor")}${way} by stairs`, lifts > 0 && plural(lifts, "elevator")].filter(Boolean).join(", ");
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
