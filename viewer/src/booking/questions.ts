// The questions a library group asks beside name and email (data/bookable.json form.questions, read by scripts/fetch_bookable.py).
// The card shows them and the Worker checks the answers by the same rule. No React, tests under node.

/** name: the form's own field. kind: its input. options: the answers it takes, none for a typed one. */
export interface Question { name: string; label: string; kind: "text" | "textarea" | "select" | "radio" | "checkbox"; options: string[]; required: boolean }
/** Answers by field name; never kept or logged, as they can hold a student number. */
export type Answers = Record<string, string[]>;

/** A tick's words, without "By checking this box,", and the page they name, if any: the address would not fit a phone's line, and a label's text cannot be a link. */
export function tickText(label: string): { text: string; page?: string } {
  const text = label.replace(/^by checking (the|this) box,\s*/i, ""), page = text.match(/https:\/\/[^\s),]*[^\s),.?]/)?.[0];
  return page ? { text: text.replace(page, "the page below"), page } : { text };
}

/** Whether the library would send this answer back: missing, too long, or not one it offers. */
export function unmet(q: Question, answer: string[] = []): boolean {
  const given = answer.filter((v) => v.trim());
  return given.length ? given.some((v) => v.length > 500 || (q.options.length > 0 && !q.options.includes(v))) : q.required;
}

/** The answers in a request, one entry per question; null when one is unmet. Fields the group does not ask are dropped. */
export function readAnswers(questions: Question[], raw: unknown): Answers | null {
  const given = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Answers = {};
  for (const q of questions) {
    const a = given[q.name] ?? [];
    if (!Array.isArray(a) || a.length > 20 || a.some((v) => typeof v !== "string") || unmet(q, a)) return null;
    out[q.name] = a.map((v: string) => v.trim()).filter(Boolean);
  }
  return out;
}
