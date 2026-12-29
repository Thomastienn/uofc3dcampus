// Co-op and internship programs (data/work_terms_manual.json, which says its own shape), and whether a search asks for them.
export interface WorkProgram {
  name: string; who: string; level: "Undergraduate" | "Graduate"; length: string; when: { text: string; note: string }[]; needs: string[]; disagree?: string; steps: string[]; costs?: string;
  good: string[]; fields?: string[]; office?: { building: string; room: string }; email: string; phone?: string; sources: { source: string; url: string }[];
}
export interface WorkTerms { read: string; programs: WorkProgram[]; international: { text: string; source: string; url: string } }

export const asksWork = (q: string) => /\b(?:co-?op|co op|intern|interns|internships?|work terms?)\b/i.test(q);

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
