// Co-op and internship programs (data/work_terms_manual.json, which says its own shape), and whether a search asks for them.
export interface WorkProgram {
  name: string; who: string; level: "Undergraduate" | "Graduate"; length: string; when: { text: string; note: string }[]; needs: string[]; disagree?: string; steps: string[]; costs?: string;
  good: string[]; fields?: string[]; office?: { building: string; room: string }; email: string; phone?: string; sources: { source: string; url: string }[];
}
export interface WorkTerms { read: string; programs: WorkProgram[]; international: { text: string; source: string; url: string } }

export const asksWork = (q: string) => /\b(?:co-?op|co op|intern|interns|internships?|work terms?)\b/i.test(q);

let file: Promise<WorkTerms | null> | undefined;
/** Null when it did not load, and tried again the next time. */
export const loadWork = () => (file ??= fetch("/work_terms_manual.json").then((r) => (r.ok ? (r.json() as Promise<WorkTerms>) : Promise.reject(new Error(`work_terms_manual.json ${r.status}`)))).catch(() => ((file = undefined), null)));
