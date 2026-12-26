// Courses by what a search means, when no title has its words (find.ts): "robots" is near Artificial Intelligence, "becoming a vet" asks for classes on animals.
import { words } from "../../map/places/query/match.ts";
import { meaningFinder, SMALL, type Vectors } from "../../map/places/query/meaning.ts";
import type { Needs } from "../../map/places/query/needs.ts";
import type { CourseHit, CourseIndex } from "../courses.ts";

/** The words that ask for classes. "Study" does not where it goes on to say where, when or with whom. */
const ASK = /\b(?:(?:class(?:es)?|courses?)(?= (?:about|on|in|of|for|where|that|with)\b|$)|electives?|learn(?:ing)?|(?:major|minor)(?:ing)? in|become|becoming|(?:to |^)be an?|stud(?:y|ying)(?! (?:spots?|spaces?|rooms?|areas?|places?|halls?|groups?|sessions?|tables?|lounges?|pods?|alone|quiet|with|in|at|for|all|late|skills?|help|after|before|between)\b))\b/gi;
/** Words around a topic that are none, besides SMALL. */
const LIGHT = new Set("about like good fun easy intro introduction beginner beginners something anything stuff things take taking best cool interesting really next first last early between before after during".split(" "));
/** What q asks classes about: "movies" of "elective about movies"; "" when it asks for none. */
export function topicOf(q: string): string {
  const rest = q.replace(ASK, " ");
  return rest === q ? "" : words(rest).filter((w) => !SMALL.has(w) && !LIGHT.has(w)).join(" ");
}

/** Courses listed when the query did not ask for them. */
export const FEW = 4;
/** What a query means is a course from CUT; those this much (GAP) under the best are left out. */
const CUT = 0.6, GAP = 0.15;
/** Finds the few courses and subjects that are about what a query means, by their titles and names and the phrases for each subject; null for none that fits by least. */
export function courseMeanings(ix: CourseIndex, phrases: Needs, vectors: Vectors) {
  const about = meaningFinder(Object.entries(ix.subjects).flatMap(([s, list]) => [
    ...list.map(([number, title]): [string, string] => [`${s} ${number}`, title]), ...[ix.names[s] ?? s, ...(phrases[s] ?? [])].map((text): [string, string] => [s, text])]), vectors);
  const row = (key: string): CourseHit => {
    const [subject, number] = key.split(" "), list = ix.subjects[subject], title = list.find(([n]) => n === number)?.[1];
    return title ? { subject, number, title } : { subject, name: ix.names[subject], count: list.length };
  };
  return (q: string, least = CUT): { hits: CourseHit[]; fit: number } | null => {
    const all = [...about(q)].filter(([, x]) => x.fit >= least).sort((a, b) => b[1].fit - a[1].fit), fit = all[0]?.[1].fit;
    return all.length ? { fit, hits: all.filter(([, x]) => x.fit >= fit - GAP).slice(0, FEW).map(([key]) => row(key)) } : null;
  };
}
