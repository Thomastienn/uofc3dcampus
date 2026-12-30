// Someone's class schedule as copied from the student portal, or typed ("ACCT 217 L01"), read into the classes in it. What a class is comes
// from the public class schedule, by its class number or its section; the text only says which ones, and the building of each. Nothing else
// in it is kept: a name, a student number, a room. Pure.
import type { Section, SubjectFile, Term } from "../courses.ts";

/** A class someone has: its key in the public schedule, and the code of the building they say it is in. All that is saved of it (mine.ts). */
export interface Mine { term: string; subject: string; number: string; nbr: string; at?: string }
/** missed: courses named in the text with no class found, "ACCT 217". */
export interface Read { found: Mine[]; missed: string[] }

/** Whether a search is for the user's own classes. */
export const asksMine = (q: string) => /\b(?:my|import|add)\s+(?:\w+\s+)?(?:class(?:es)?|courses|schedule|timetable)\b/i.test(q);

const COURSE = /\b([A-Z]{3,4})[ \t-]*(\d{3}(?:\.\d{2})?[A-Z]?)\b/gi;
interface Named { subject: string; number: string; from: number; to: number }

/** Every course named in the text that the university has, in order. known: the index's subjects. */
export const coursesIn = (text: string, known: Record<string, [number: string, ...unknown[]][]>): Named[] =>
  [...text.matchAll(COURSE)].flatMap((m) => {
    const subject = m[1].toUpperCase(), number = m[2].toUpperCase();
    return Object.hasOwn(known, subject) && known[subject].some(([n]) => n === number) ? [{ subject, number, from: m.index, to: m.index + m[0].length }] : [];
  });

/** A section's name in the schedule ("01", "B05", "T12") from each way it is written: "L01", "LEC 1", "01-LEC", and "- 01" right after the course. */
function labels(text: string): { name: string; i: number }[] {
  const two = (n: string) => n.padStart(2, "0"), KIND: Record<string, string> = { LEC: "", LAB: "B", TUT: "T", SEM: "S" };
  return [
    ...[...text.matchAll(/^\s*-\s*([BTS]?\d{2})\b/g)].map((m) => ({ name: m[1], i: m.index })),
    ...[...text.matchAll(/\b([LBTS])(\d{2})\b/gi)].map((m) => ({ name: m[1].toUpperCase().replace("L", "") + m[2], i: m.index })),
    ...[...text.matchAll(/\b(LEC|LAB|TUT|SEM)[A-Z]*[ \t-]*(\d{1,2})\b(?!:)/gi)].map((m) => ({ name: KIND[m[1].toUpperCase()] + two(m[2]), i: m.index })),
    ...[...text.matchAll(/\b(\d{2})[ \t]*-[ \t]*(LEC|LAB|TUT|SEM)/gi)].map((m) => ({ name: KIND[m[2].toUpperCase()] + m[1], i: m.index })),
  ];
}

/** files: the subject file of each course named, by subject. terms: those not over, soonest first. buildings: every building's code. */
export function readPaste(text: string, known: Parameters<typeof coursesIn>[1], files: Record<string, SubjectFile>, terms: Term[], buildings: string[]): Read {
  const named = coursesIn(text, known), found = new Map<string, Mine>(), hit = new Set<string>(), asked = new Set<string>();
  // a room, "SH 157", or a building alone at the end of a line
  const place = () => new RegExp(!buildings.length ? "(?!)" : `\\b(${[...buildings].sort((a, b) => b.length - a.length).join("|")})(?:[ \\t-]?[A-Z]{0,2}\\d{1,4}[A-Z]{0,2}\\b|[ \\t]*$)`, "gm");
  for (const [i, c] of named.entries()) {
    const course = `${c.subject} ${c.number}`, part = text.slice(c.to, named[i + 1]?.from);
    if (/\bdropped\b/i.test(part) && !/\benrolled\b/i.test(part)) continue; // the portal lists those too
    asked.add(course);
    const places = [...part.matchAll(place())], bare = part.replace(place(), (m) => " ".repeat(m.length)); // a room "B12" is no lab
    for (const t of terms) {
      const sections = files[c.subject]?.sections[c.number]?.[t.id] ?? [], of = (test: (s: Section) => number | undefined) =>
        sections.flatMap((s) => { const at = test(s); return at === undefined ? [] : [{ s, at }]; }).sort((a, b) => a.at - b.at);
      const numbers = new Map([...part.matchAll(/\b\d{5}\b/g)].map((m) => [m[0], m.index])), names = new Map(labels(bare).map((l) => [l.name, l.i]));
      const byNumber = of((s) => numbers.get(String(s.classNbr))), hits = byNumber.length ? byNumber : of((s) => names.get(s.section));
      for (const [j, { s, at }] of hits.entries()) {
        const nbr = String(s.classNbr), key = `${t.id} ${nbr}`, b = places.find((p) => p.index > at && p.index < (hits[j + 1]?.at ?? Infinity))?.[1];
        found.set(key, { term: t.id, subject: c.subject, number: c.number, nbr, ...((b ?? found.get(key)?.at) && { at: b ?? found.get(key)?.at }) });
      }
      if (hits.length) { hit.add(course); break; }
    }
  }
  return { found: [...found.values()], missed: [...asked].filter((c) => !hit.has(c)) };
}
