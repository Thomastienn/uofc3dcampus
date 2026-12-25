// A written step (../steps.ts) in words a voice reads well: buildings by their names, room codes letter by letter, "metres" for "m". Pure.
import type { Step } from "../steps.ts";

/** "211A" as "211 A", "B1" as "B 1", "EL01A" as "E L 01 A": a voice would read letters in a row as a word. */
const spell = (code: string) => code.replace(/-/g, " ").replace(/[A-Z](?=[A-Z\d])|\d(?=[A-Z])/g, "$& ");

/** `names`: each building's name by its code. */
export function spoken({ kind, text }: Pick<Step, "kind" | "text">, names: ReadonlyMap<string, string>): string {
  if (kind === "arrive") text = text.replace(/^Arrive back at/, "You are back at").replace(/^Arrive at/, "You have arrived at");
  if (kind === "stair" || kind === "elevator") text = text.replace(/ \d+ floors? to /, " to "); // the floor to get to says it
  return text
    .replace(/\b(\d+) m outside/, "$1 metres outside")
    .replace(/\bfloor 0*([A-Z\d]+)/g, (_, level: string) => `floor ${spell(level)}`)
    .replace(/\b([A-Z]+) ([A-Z\d-]*\d[A-Z\d-]*)\b/g, (all, b: string, room: string) => (names.has(b) ? `${spell(b)} ${spell(room)}` : all))
    .replace(/\b[A-Z]{2,}\b/g, (b) => names.get(b) ?? b);
}
