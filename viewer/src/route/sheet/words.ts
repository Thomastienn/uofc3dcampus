// What the directions sheet says of a way: its few turning points, each in a few words a guest knows. Pure.
import type { BuildingRef } from "../../ui/store.ts";
import type { Step } from "../steps.ts";

/** One line of a way. kind: its picture; "steps" are stairs outside, a "note" is what a guest should know besides the way. */
export interface Turn { kind: Step["kind"] | "steps" | "note"; text: string }

/** m: a walk outside shorter than this, after the first, is only the gap between two doors. */
const GAP = 100;

/** The route's steps (steps.ts) cut to what a guest must do, buildings by their names. `own`: the code of the building the place is in; `level`: a room's floor. */
export function turns(steps: Pick<Step, "kind" | "text">[], own: string | undefined, buildings: BuildingRef[], level?: string): Turn[] {
  const names = new Map(buildings.map((b) => [b.id, b.name]));
  const climbs = steps.some((s) => s.kind === "stair" || s.kind === "elevator");
  const said = steps.filter((s, i) => s.kind !== "arrive" && !(s.kind === "walk" && i && Number(/\d+/.exec(s.text)) < GAP)).map(({ kind, text }) => ({ kind, text: text
    .replace(/^Walk about (\d+ m) outside$/, "Walk $1")
    .replace(/^Go through ([^,]*)(, (in|out) (by|on) .*)?/, "Through $1")
    .replace(", where this is floor", ", now floor")
    .replace(/^Take the stairs (up|down) \d+ floors?/, "Stairs $1")
    .replace(/^Take the elevator (up|down) \d+ floors?/, "Elevator")
    .replace(/ on the (\w+) side$/, " by the $1 door")
    .replace(/ by the main entrance.*/, " by the main entrance")
    .replace(new RegExp(`^Enter ${own}\\b`), "Go in")
    .replace(/^Go in by/, "Use")
    .replace(/^Leave \w+/, "Go out")
    .replace(/\bfloor 0+(?=\d)/g, "floor ")
    .replace(/\b[A-Z]{1,4}\b/g, (code) => names.get(code) ?? code) }));
  return level && !climbs ? [...said, { kind: "arrive", text: `Stay on ${floorSay(level).replace("F", "f")}` }] : said;
}

export const floorSay = (level: string) => `Floor ${level.replace(/^0+(?=\d)/, "")}${/^B\d*$/.test(level) ? " (basement)" : ""}`;
