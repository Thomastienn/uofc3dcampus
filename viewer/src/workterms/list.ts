// Co-op and internship programs (data/work_terms_manual.json, which says its own shape), and whether a search asks for them.
import { monthDay, type Window } from "../dates/strips/year.ts";

export interface WorkProgram {
  name: string; who: string; level: "Undergraduate" | "Graduate"; length: string; when: { text: string; note: string }[]; needs: string[]; disagree?: string; steps: string[]; costs?: string;
  good: string[]; fields?: string[]; office?: { building: string; room: string }; email: string; phone?: string; sources: { source: string; url: string }[];
}
export interface WorkTerms { read: string; programs: WorkProgram[]; international: { text: string; source: string; url: string } }

export const asksWork = (q: string) => /\b(?:co-?op|co op|intern|interns|internships?|work terms?)\b/i.test(q);

/** The days a line on when to apply names: "Apply October 1 to 31", "Apply January to February", "Apply by October 15", "Employers hire all year"; undefined for any other. */
export function windowOf(text: string): Window | undefined {
  if (/ all year$/.test(text)) return { from: "01-01", to: "12-31" };
  const [, by, from, to] = /^Apply (by )?([A-Z][a-z]+(?: \d+)?)(?: to ([A-Z]?[a-z]*\d*))?$/.exec(text) ?? [];
  if (!from) return;
  return by ? { to: monthDay(from)! } : { from: monthDay(from)!, to: monthDay(/^\d/.test(to) ? `${from.split(" ")[0]} ${to}` : to, "last")! };
}
/** The same line in a few words: "Oct 1 to 31", "By Oct 15", "All year". */
export function whenShort(text: string): string {
  const say = text.replace(/^(Apply|Employers hire) /, "").replace(/\b(Jan|Feb|Aug|Sep|Oct|Nov|Dec)[a-z]+/g, "$1");
  return say[0].toUpperCase() + say.slice(1);
}

/** Of data/page_facts.json: the day each page was last seen to say what we copied, and the first day it did not. */
type Pages = Record<string, { read: string; gone?: string }>;
/** The day the file's facts from a page are from: read by hand, or confirmed by a script since. */
export const workRead = (f: { read: string; pages: Pages }, url: string) =>
  ({ read: [f.read, f.pages[url]?.read ?? ""].sort()[1], changed: f.pages[url]?.gone });

const json = (r: Response) => (r.ok ? r.json() : Promise.reject(new Error(`${r.url} ${r.status}`)));
let file: Promise<(WorkTerms & { pages: Pages }) | null> | undefined;
/** Null when it did not load, and tried again the next time. */
export const loadWork = () => (file ??= Promise.all([fetch("/work_terms_manual.json").then(json) as Promise<WorkTerms>, fetch("/page_facts.json").then(json).then((d) => d.whole as Pages, () => ({}))])
  .then(([work, pages]) => ({ ...work, pages })).catch(() => ((file = undefined), null)));
