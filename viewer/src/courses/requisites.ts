// The calendar's requirement paragraphs (prerequisites, antirequisites, notes) read into rows of course mentions, so
// the card shows "CPSC 319 or CPSC 331" as courses to open instead of "Computer Science 319 or 331".
import { fits } from "../campus/facts/hints.ts";
import type { Course, CourseIndex, Lead } from "./courses.ts";

/** The calendar's labelled paragraphs ("Prerequisite(s): ...") under one name each, in the order shown. */
const REQS: [RegExp, string][] = [
  [/^pre-?r\w*quisites?(\(s\))? or co-?requisites?(\(s\))?$/i, "Pre- or corequisites"],
  [/^pre-?r\w*quisites?(\(s\))?$/i, "Prerequisites"], [/^co-?requisites?(\(s\))?$/i, "Corequisites"],
  [/^anti-?requisites?(\(s\))?$/i, "Antirequisites"], [/^notes?$/i, "Notes"], [/^also known as( \(formerly\))?$/i, "Also known as"],
];
/** A description split into its plain paragraphs and its labelled requirements; an unknown label stays in `about`. */
export function splitDescription(d: string) {
  const about: string[] = [], reqs: { label: string; text: string }[] = [];
  for (const p of d.split(/\n+/).map((p) => p.trim()).filter(Boolean)) {
    const m = /^([^:]{3,40}):\s*(.+)$/s.exec(p), label = m && REQS.find(([re]) => re.test(m[1].trim()))?.[1];
    if (label) reqs.push({ label, text: m[2] }); else about.push(p);
  }
  return { about, reqs };
}

/** A course a text names; a string bit is the text between. */
export type Bit = string | { subject: string; number: string };
/** "319", "397.01", "502B"; not "300-level". */
const NUM = String.raw`\d{3}(?:\.\d{2})?[A-Z]?\b(?!-)`;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const finders = new WeakMap<CourseIndex, { re: RegExp; codes: Map<string, string[]> }>();
/** Splits a text at the courses it names: a subject's name or code and a number ("Computer Science 319", "CPSC 319"),
 *  then the numbers listed after it ("319, 331 or 351", "and either 502 or 506"). A name two subjects share picks the
 *  code written after it ("Nursing (NRSG) 501"), else the one with that number. */
export function mentions(text: string, ix: CourseIndex): Bit[] {
  let f = finders.get(ix);
  if (!f) {
    const codes = new Map<string, string[]>();
    for (const [code, name] of Object.entries(ix.names ?? {})) for (const k of [name, code]) codes.set(k, [...(codes.get(k) ?? []), code]);
    const alts = [...codes.keys()].sort((a, b) => b.length - a.length).map(esc).join("|");
    f = { re: new RegExp(String.raw`\b(${alts})(?:\s+\(([A-Z]{3,4})\))?\s+(${NUM})`, "g"), codes };
    finders.set(ix, f);
  }
  const bits: Bit[] = [], more = new RegExp(String.raw`((?:\s*,\s*(?:(?:or|and)\s+)?|\s+(?:or|and)\s+)(?:(?:either|both|any of|one of|all of)\s+)?)(${NUM})`, "y");
  let at = 0;
  for (let m: RegExpExecArray | null; (f.re.lastIndex = at, m = f.re.exec(text)); ) {
    const list = m[2] && f.codes.get(m[1])!.includes(m[2]) ? [m[2]] : f.codes.get(m[1])!, n = m[3];
    const subject = list.find((s) => ix.subjects[s]?.some(([x]) => x === n)) ?? list[0];
    if (m.index > at) bits.push(text.slice(at, m.index));
    bits.push({ subject, number: n });
    at = m.index + m[0].length;
    for (let k: RegExpExecArray | null; (more.lastIndex = at, k = more.exec(text)); at = more.lastIndex) bits.push(k[1], { subject, number: k[2] });
  }
  if (at < text.length) bits.push(text.slice(at));
  return bits;
}

/** Per course ("CPSC 331"), the courses whose prerequisites or corequisites name it, in catalog order. Named is not needed:
 *  it can be one of several options. co: named as a corequisite only. Courses named after "excluding" do not count. */
export function namedBy(courses: Course[], ix: CourseIndex) {
  const by: Record<string, Omit<Lead, "terms">[]> = {};
  for (const { subject, number, title, description } of courses) {
    const found = new Map<string, boolean>();
    for (const { label, text } of splitDescription(description).reqs) {
      if (!/^(Pre|Coreq)/.test(label)) continue;
      for (const b of mentions(text.replace(/\bexcluding [^).;]*/gi, ""), ix)) {
        if (typeof b === "string" || (b.subject === subject && b.number === number)) continue;
        const code = `${b.subject} ${b.number}`;
        // "Corequisite(s): Prerequisite or Corequisite: Law 511." takes it either way
        found.set(code, label === "Corequisites" && !/^pre-?requisite/i.test(text) && found.get(code) !== false);
      }
    }
    for (const [code, co] of found) (by[code] ??= []).push({ subject, number, title, ...(co && { co }) });
  }
  return by;
}

/** Whether a description names no prerequisite or corequisite, however the calendar spells or labels it. */
export const listsNone = (d: string) => !/requis|rquis/i.test(d.replace(/anti-?requisite/gi, ""));

/** A requirement's clauses, one row each: the text splits at ";", and a clause's leading "and" or "or" says how it joins.
 *  "Credit for X and Y will not be allowed." lists the other courses only. */
export function clauses(text: string, self: string, ix: CourseIndex): { join?: string; bits: Bit[] }[] {
  const credit = /^credit for (.+?) will not be allowed\.?\s*(.*)$/is.exec(text.trim());
  if (credit) {
    const others = mentions(credit[1], ix).filter((b) => typeof b !== "string" && `${b.subject} ${b.number}` !== self);
    if (others.length) return [{ bits: others.flatMap((b, i) => (i ? [" ", b] : [b])) }, ...(credit[2] ? [{ bits: mentions(credit[2], ix) }] : [])];
  }
  return text.split(/;\s*/).map((t) => t.trim().replace(/\.$/, "")).filter(Boolean).map((t) => {
    const j = /^(and|or)\s+/i.exec(t);
    return { join: j?.[1].toLowerCase(), bits: mentions(j ? t.slice(j[0].length) : t, ix) };
  });
}

/** Words with courses in them, or a list of courses that stands on a row of its own. */
export type Part = Bit[] | { list: Exclude<Bit, string>[] };
const LINK = /^\s*(?:,|,?\s*(or|and))?\s*$/i;
/** A clause's bits with its longer lists set apart, so what is asked reads before the courses: "3 units from" over its courses, or
 *  "One of" where the clause is nothing but the list. Only where the words say how many of them count: "319, and 331 or 351" can
 *  be read two ways, so it stays as written, and so does a pair, which is as short in words. join: the word before the clause. */
export function setOut(bits: Bit[], join?: string): Part[] {
  const parts: Part[] = [];
  let words: Bit[] = join ? [`${join} `] : [];
  for (let i = 0; i < bits.length; i++) {
    const list: Exclude<Bit, string>[] = [], joins = new Set<string>();
    let end = i;
    for (let b = bits[end]; typeof b === "object"; b = bits[end += 2]) {
      list.push(b);
      const link = bits[end + 1], next = typeof link === "string" && typeof bits[end + 2] === "object" ? LINK.exec(link) : null;
      if (!next) break;
      if (next[1]) joins.add(next[1].toLowerCase());
    }
    const lead = words.at(-1), whole = i === 0 && end === bits.length - 1;
    const plain = whole ? joins.size < 2 : !joins.has("and") && typeof lead === "string" && /\b(from|of)\s*$/i.test(lead);
    if (list.length < 3 || !plain) { words.push(bits[i]); continue; }
    if (whole && joins.size) words.push(joins.has("or") ? (join ? "one of" : "One of") : join ? "all of" : "All of");
    if (words.length) parts.push(words);
    parts.push({ list });
    words = [];
    i = end;
  }
  return words.length ? [...parts, words] : parts;
}

/** What a requirement asks for, in the few words that fit beside its title: the calendar's own where they do, else how many clauses are
 *  needed, "CPSC 231 or 3 others" for one that any of its courses meets, its units, or "Grade 12 math or equal"; undefined where nothing short is true of it. */
export function needsHint(title: string, text: string, self: string, ix: CourseIndex): string | undefined {
  const rows = clauses(text, self, ix), all = need(rows), codes: string[] = [];
  let subject = "", isWider = false; // it takes more than the courses named
  const own = mentions(text.trim().replace(/\.$/, ""), ix).map((b) => {
    if (typeof b === "string") { isWider ||= /\b(consent|admission|approval|equivalent|labelled|\d{3})\b/i.test(b); return b; }
    const short = b.subject === subject ? b.number : `${b.subject} ${b.number}`;
    codes.push(`${b.subject} ${b.number}`), subject = b.subject;
    return short;
  }).join("");
  const has = (re: RegExp) => re.test(own), others = new Set(codes).size - 1, units = /^\d+ units\b/.exec(own)?.[0], and = has(/\band\b|;/), one = rows.length === 1;
  // what else a list, a consent or an admission can ask for
  const besides = has(/\b(units|standing|minimum|must)\b/);
  // the subject of each part that a Grade 12 course meets: Alberta numbers those 30
  const school = own.split(/\band\b/).map((p) => /\b(Mathematics|Biology|Chemistry|Physics) 30\b/.exec(p)?.[1]);
  return [own,
    all && (all === "all" ? `${rows.length} needed` : `Any 1 of ${rows.length}`),
    // most courses are 3 units, so 3 units from a list is one of them
    one && others > 0 && !and && !isWider && (/^3 units from\b(?!.*\b(units|minimum)\b)/.test(own) || (has(/\bor\b/) && !besides)) && `${codes[0]} or ${others} ${others > 1 ? "others" : "other"}`,
    one && units && !has(/ units or\b|\bor [a-z]/) && (and || has(/\bincluding\b|\bof which\b|\. [A-Z]/) ? `${units}, with conditions` : `${units} needed`),
    codes.length > 0 && and && !units && !has(/\b(or|either|one of)\b/i) && `${codes[0]} and more`,
    !codes.length && !besides && has(/^consent\b/i) && "Consent needed",
    !codes.length && !besides && has(/^admission\b(?!.*consent)/i) && "Admission needed",
    // the other ways in stand in for it, as in "Mathematics 30-1, 212 or Mathematics 2"
    one && !besides && !has(/\b(consent|admission|grade)\b/i) && school.every(Boolean) && `Grade 12 ${school[1] ? "courses" : school[0]!.toLowerCase().replace("mathematics", "math")} or equal`,
  ].find((s): s is string => !!s && fits(title, s));
}

/** How a requirement's clauses combine: "all" when every clause after the first is bare or "and" (the calendar's
 *  "A; B; and C"), "one" when each starts with "or"; undefined for one clause or a mix, which keeps its own words. */
export function need(rows: { join?: string }[]): "all" | "one" | undefined {
  const joins = rows.slice(1).map((r) => r.join);
  if (!joins.length) return;
  if (joins.every((j) => j !== "or")) return "all";
  if (joins.every((j) => j === "or")) return "one";
}
