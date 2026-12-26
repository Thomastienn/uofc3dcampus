// Courses by what a search means, when no title has its words (find.ts): "robots" is near Artificial Intelligence.
import { meaningFinder, type Vectors } from "../../map/places/query/meaning.ts";
import type { Needs } from "../../map/places/query/needs.ts";
import type { CourseHit, CourseIndex } from "../courses.ts";

/** Courses listed when the query did not ask for them. */
export const FEW = 4;
/** What a query means is a course from CUT; those this much (GAP) under the best are left out. */
const CUT = 0.6, GAP = 0.15;
/** Finds the few courses and subjects that are about what a query means, by their titles and names and the phrases for each subject; null for none. */
export function courseMeanings(ix: CourseIndex, phrases: Needs, vectors: Vectors) {
  const about = meaningFinder(Object.entries(ix.subjects).flatMap(([s, list]) => [
    ...list.map(([number, title]): [string, string] => [`${s} ${number}`, title]), ...[ix.names[s] ?? s, ...(phrases[s] ?? [])].map((text): [string, string] => [s, text])]), vectors);
  const row = (key: string): CourseHit => {
    const [subject, number] = key.split(" "), list = ix.subjects[subject], title = list.find(([n]) => n === number)?.[1];
    return title ? { subject, number, title } : { subject, name: ix.names[subject], count: list.length };
  };
  return (q: string): { hits: CourseHit[]; fit: number } | null => {
    const all = [...about(q)].filter(([, fit]) => fit >= CUT).sort((a, b) => b[1] - a[1]), fit = all[0]?.[1];
    return all.length ? { fit, hits: all.filter((x) => x[1] >= fit - GAP).slice(0, FEW).map(([key]) => row(key)) } : null;
  };
}
