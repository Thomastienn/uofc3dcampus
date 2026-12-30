// What a course's outlines say together: how its grade changed over the terms, and its final beside those of the subject. Every number is
// counted from outlines we could read (bake/grading.ts), so the card can say how many. Pure.
import { termOrder } from "../courses.ts";
import { percent, type Group, type Mix, type TermMix, type Usual } from "./grading.ts";

const NAMES: Record<Exclude<Group, "final">, string> = { tests: "Tests", quizzes: "quizzes", labs: "labs", work: "assignments and projects", other: "other" };
/** Terms in a row whose grade was made of the same: "Fall 2024 to Fall 2025". final: 0 to 1, as its bar is drawn. */
export interface Run { name: string; say: string; final: number; rest: string }

const finals = (mixes: Mix[]) => mixes.map((m) => m.final ?? 0);
const finalSay = (ns: number[]) => (Math.max(...ns) ? `Final ${percent(ns)}` : "No final");
/** "Tests 35%, labs 20%, other 5%". */
function restSay(mixes: Mix[]) {
  const say = (Object.keys(NAMES) as (keyof typeof NAMES)[]).flatMap((g) => (mixes.some((m) => m[g]) ? [`${NAMES[g]} ${percent(mixes.map((m) => m[g] ?? 0))}`] : [])).join(", ");
  return say.replace(/^./, (c) => c.toUpperCase());
}
const key = (t: TermMix) => t.mixes.map((m) => JSON.stringify(Object.entries(m).sort())).sort().join();

/** How the make-up changed, newest first; null where it did not, or one term alone was read. */
export function changes(terms: TermMix[]): { title: string; runs: Run[] } | null {
  const runs: TermMix[][] = [];
  for (const t of [...terms].sort((a, b) => termOrder(b.term) - termOrder(a.term))) {
    const last = runs.at(-1);
    if (last && key(last[0]) === key(t)) last.push(t);
    else runs.push([t]);
  }
  if (runs.length < 2) return null;
  const all = terms.flatMap((t) => finals(t.mixes)), low = Math.min(...all), high = Math.max(...all);
  const title = low === high ? `${high ? `The final stayed ${high}%` : "There was never a final"} and the rest changed`
    : low ? `The final was worth ${low} to ${high}%` : `The final went between none and ${high}%`;
  return {
    title: `${title} over ${terms.length} terms`,
    runs: runs.map((r) => ({
      name: r.length > 1 ? `${r.at(-1)!.term} to ${r[0].term}` : r[0].term,
      say: finalSay(finals(r[0].mixes)), final: Math.max(...finals(r[0].mixes)) / 100, rest: restSay(r[0].mixes),
    })),
  };
}

/** Fewer courses than this have no usual final. */
const ENOUGH = 5;
/** A final beside the usual one of the subject's courses at its level; null with too few of them. half: exactly half have none, so the
 *  middle is a number that stands for no course, and is not shown. */
export function compare(final: number, usual: Usual | undefined) {
  if (!usual || usual.of < ENOUGH) return null;
  const by = final - usual.final, half = usual.none * 2 === usual.of;
  return {
    half,
    title: half ? "Half of them have no final" : !usual.final ? (final ? "A final, where most have none" : "No final, like most of them")
      : !final ? "No final, where one is usual" : !by ? "The final is worth as much as usual" : `The final is worth ${by > 0 ? "more" : "less"} than usual`,
    say: (n: number) => (n ? `Final ${n}%` : "No final"),
    none: usual.none ? `${usual.none} of the ${usual.of} have no final.` : `All ${usual.of} have a final.`,
  };
}
