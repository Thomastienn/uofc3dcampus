// What the outlines of Science's courses say of their grades, from data/outline_facts.json (scripts/fetch_outline_facts.py) by the rows of
// data/outlines.json, as a course's card shows it (../src/courses/outline/). bake/courses.ts writes it to data/grading/<SUBJECT>.json.
// Left out: rooms and emails, which the app does not show (PRODUCT.md), who teaches, which the card has from the class search, and the
// full words of terms no card opens on. Pure.
import { termOrder } from "../src/courses/courses.ts";
import { GROUPS, hasFinal, mixOf, PLACES, type Book, type GradingFile, type Kind, type Outline, type Outside, type Part, type Said, type TermMix, type Usual } from "../src/courses/outline/grading.ts";

interface PrintedPart { name: string; weight: number; kind: Kind; due: string | null; date?: string; time?: string; minutes?: number; where?: string; how?: string; note?: string; dateOff?: boolean }
interface Activity { activity: string; when: string | null; date: string | null; time: string | null; minutes: number | null; dateOff?: boolean }
/** An outline as data/outline_facts.json has it: the fields read here. */
export interface Facts {
  term: string; approved: string | null; parts: PrintedPart[] | null; bonus: PrintedPart[]; cutoffs: Record<string, number> | null; textbooks: Book[] | null;
  examPolicy: string | null; passRule: string | null; fees: string | null; outOfClass: Activity[]; read: string; termOff?: boolean;
}
export type FactsByUrl = Record<string, Facts | undefined>;
export interface Row { subject: string; number: string; term: string; sections: string | null; url: string }

/** Takes rooms ("SA204", "BI 211/249", "room 148") and emails out of printed words, and shows where. codes: the buildings'. */
export function hider(codes: string[]) {
  // three digits for TI: "TI 30X" is a calculator. In capitals only: "pp 120" is a page
  const coded = new RegExp(String.raw`\b(?:(?:${codes.filter((c) => c !== "TI").sort((a, b) => b.length - a.length).join("|")}) ?B?\d{2,4}|TI ?\d{3})[A-Z]?(?:/\d{2,4})*\b`, "g");
  const room = /\b(?:rooms?|rm\.?) ?#?\d{2,4}[A-Z]?\b(?! ?(?:min|hour))/gi;
  return (s: string) => s.replace(/[\w.+-]+@[\w-]+\.[\w.-]*\w/g, "[email]").replace(coded, "[room]").replace(room, "[room]");
}
/** Printed words with the line breaks of the page's width taken out. */
const tidy = (s: string) => s.replace(/[ \t]+/g, " ").replace(/ ?\n ?(?=[a-z])/g, " ").replace(/ ?\n ?/g, "\n").trim();

const AT: [RegExp, keyof typeof PLACES][] = [[/^out[- ]of[- ]class/i, "outside"], [/^in[- ]lecture/i, "lecture"], [/^in[- ]class/i, "class"], [/^in[- ]lab/i, "lab"], [/^in[- ]tutorial/i, "tutorial"]];
const REGISTRAR = /registrar|^final exams? schedule$/i;
const NO_FEES = /^(there are no [^.]*|n\/?a|none)\.?$/i;
/** The first month of a term. */
const STARTS: Record<string, number> = { Winter: 1, Spring: 5, Summer: 5, Fall: 8 };
/** Whether a date is in the year from a term's start: a course can go on into the next term, but none has a test last year. */
const fits = (date: string, term: string) => {
  const months = +date.slice(0, 4) * 12 + +date.slice(5, 7) - +term.slice(-4) * 12 - STARTS[term.slice(0, -5)];
  return months >= 0 && months < 12;
};
const bare = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function partOf(p: PrintedPart, hide: (s: string) => string): Part {
  const said = tidy(p.due ?? ""), byRegistrar = REGISTRAR.test(said) && said.length < 90, planned = p.date && !p.dateOff;
  const at = byRegistrar ? "registrar" : AT.find(([re]) => re.test(p.where ?? ""))?.[1], how = p.how && (/online/i.test(p.how) ? "online" as const : "in person" as const);
  return {
    name: hide(tidy(p.name)), weight: p.weight, kind: p.kind,
    ...(planned && { date: p.date, ...(p.time && { time: p.time, minutes: p.minutes }) }), ...(at && { at }), ...(how && { how }),
    ...(!planned && !byRegistrar && said && { due: hide(said) }), ...(p.dateOff && { old: true as const }), ...(p.note && { note: hide(tidy(p.note)) }),
  };
}

/** Gives a part the time its outline prints in another place, under activities outside class hours; returns the activities that are no part. */
function placeActivities(parts: Part[], list: Activity[], term: string, hide: (s: string) => string): Outside[] {
  return list.flatMap((x) => {
    const at = { ...(x.date && { date: x.date }), ...(x.time && { time: x.time, ...(x.minutes && { minutes: x.minutes }) }) }, ok = !x.dateOff && (!x.date || fits(x.date, term));
    const same = parts.find((p) => bare(p.name) === bare(x.activity) && (!p.date || !x.date || p.date === x.date))
      ?? parts.find((p) => p.date && p.date === x.date && !p.time && ["final", "exam", "quiz"].includes(p.kind));
    if (same) {
      if (ok && !same.old && !same.time) Object.assign(same, at, { at: same.at ?? "outside" });
      return [];
    }
    return x.when ? [{ what: hide(tidy(x.activity)), ...(x.date && ok ? at : { say: hide(tidy(x.when)) }) }] : [];
  });
}

function saidOf(f: Facts, term: string, hide: (s: string) => string): Said | null {
  if (!f.parts) return null;
  const parts = f.parts.map((p) => partOf(p, hide)), outside = placeActivities(parts, f.outOfClass, f.termOff ? f.term : term, hide), words = (s: string | null) => (s ? hide(tidy(s)) : undefined);
  const exams = words(f.examPolicy), pass = words(f.passRule), fees = words(f.fees);
  return {
    parts, ...(f.termOff && { of: f.term }), ...(f.approved && { approved: f.approved }), ...(f.bonus.length && { bonus: f.bonus.map((p) => partOf(p, hide)) }), ...(outside.length && { outside }),
    ...(f.cutoffs && { cutoffs: f.cutoffs }), textbooks: f.textbooks && f.textbooks.map((b) => ({ text: hide(tidy(b.text)), need: b.need })),
    ...(exams && { exams }), ...(pass && { pass }), ...(fees && !NO_FEES.test(fees) && { fees }),
  };
}

/** A term's outlines, one for all sections that say the same. */
function outlinesOf(rows: Row[], facts: FactsByUrl, hide: (s: string) => string): Outline[] {
  const by = new Map<string, Outline>();
  for (const r of rows) {
    const f = facts[r.url], said = f ? saidOf(f, r.term, hide) : null, key = JSON.stringify(said), o = by.get(key);
    if (!o) by.set(key, { sections: [r.sections], url: r.url, read: f?.read ?? "", said });
    else if (!o.sections.includes(r.sections)) o.sections.push(r.sections);
  }
  return [...by.values()];
}

/** Outlines whose grade we could read, of the term they are posted for, that do not leave open whether there is a final: what is counted. */
const counted = (rows: Row[], facts: FactsByUrl) => rows.flatMap((r) => { const f = facts[r.url]; return f?.parts && !f.termOff && hasFinal(f.parts, `${f.examPolicy ?? ""}\n${f.passRule ?? ""}`) !== undefined ? [f.parts] : []; });
const finalOf = (parts: { kind: Kind; weight: number }[]) => parts.reduce((n, p) => n + (GROUPS[p.kind] === "final" ? p.weight : 0), 0);
const mean = (ns: number[]) => ns.reduce((a, b) => a + b, 0) / ns.length;
function middle(ns: number[]): number {
  const s = [...ns].sort((a, b) => a - b), i = s.length >> 1;
  return Math.round((s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2) * 10) / 10;
}

const byKey = <T>(list: T[], key: (x: T) => string) => { const m = new Map<string, T[]>(); for (const x of list) m.set(key(x), [...(m.get(key(x)) ?? []), x]); return m; };

/** The file of each subject. level: a course's ("undergraduate"), undefined for one the catalog does not have. terms: those a card can be on. */
export function gradingFiles(rows: Row[], facts: FactsByUrl, level: (subject: string, number: string) => string | undefined, terms: string[], hide: (s: string) => string): Record<string, GradingFile> {
  const out: Record<string, GradingFile> = {}, finals: Record<string, Record<string, number[]>> = {};
  for (const list of byKey(rows, (r) => `${r.subject} ${r.number}`).values()) {
    const { subject, number } = list[0], at = level(subject, number);
    if (!at) continue;
    const byTerm = [...byKey(list, (r) => r.term)].sort(([a], [b]) => termOrder(b) - termOrder(a));
    const read = byTerm.flatMap(([term, of]): TermMix[] => {
      const mixes = [...new Map(counted(of, facts).map((p) => mixOf(p as Part[])).map((m) => [JSON.stringify(m), m])).values()];
      return mixes.length ? [{ term, mixes }] : [];
    });
    const newest = byTerm.map(([, of]) => counted(of, facts)).find((l) => l.length);
    if (newest) ((finals[subject] ??= {})[at] ??= []).push(mean(newest.map(finalOf)));
    const shown = byTerm.filter(([t], i) => !i || terms.includes(t)).map(([term, of]) => ({ term, outlines: outlinesOf(of, facts, hide) }));
    (out[subject] ??= { courses: {}, usual: {} }).courses[number] = { level: at, shown, terms: read };
  }
  for (const [s, levels] of Object.entries(finals)) for (const [l, ns] of Object.entries(levels)) out[s].usual[l] = { final: middle(ns), of: ns.length, none: ns.filter((n) => !n).length } satisfies Usual;
  return out;
}

/** Whether a course has no final exam in a term: false when one of its outlines has it, undefined when it has none or one could not be read. */
export function noFinal(rows: Row[], facts: FactsByUrl): boolean | undefined {
  const read = counted(rows, facts);
  return rows.length && read.length === rows.length ? read.every((parts) => !finalOf(parts)) : undefined;
}
