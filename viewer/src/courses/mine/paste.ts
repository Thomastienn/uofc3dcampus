// Someone's class schedule as copied from the student portal, taken from its calendar file (ics.ts), or typed ("ACCT 217 L01"), read into the classes in it. What a class is comes
// from the public class schedule, by its class number or its section; the text only says which ones, and the room of each. Nothing else
// in it is kept, such as a name or a student number. Pure.
import { DAY_NO, plusDays, type Section, type SubjectFile, type Term } from "../courses.ts";
import { icsEvents, type Event } from "./ics.ts";

/** at: a building's code, "ST"; room: its room's number, "139", or without at the place as written, one our map does not have ("KN 120"). */
export interface Place { at?: string; room?: string }
/** Where a class meets on these days ("TuTh") at this start, from the day `on` to the day `to`, both included; from a pasted page, which has no dates, "" and "9". */
export interface Meets extends Place { on: string; to: string; days: string; start: string }
/** A class someone has: its key in the public schedule, and where it is. All that is saved of it (mine.ts). by: only when it is not always in one place. */
export interface Mine extends Place { term: string; subject: string; number: string; nbr: string; by?: Meets[] }
/** A class's key among all terms'. */
export const keyOf = (term: string, nbr: unknown) => `${term} ${nbr}`;
/** out: the keys of the classes the text rules out: the other sections of a kind it has one of, as after a swap, and those of a dropped course.
 *  missed: courses named in it with no class found, "ACCT 217", or by title in a calendar file. */
export interface Read { found: Mine[]; out: string[]; missed: string[] }

/** Whether a search is for the user's own classes. */
export const asksMine = (q: string) => /\b(?:my|import|add)\s+(?:\w+\s+)?(?:class(?:es)?|courses|schedule|timetable)\b/i.test(q);

const COURSE = /\b([A-Z]{3,4})[ \t\xa0-]*(\d{3}(?:\.\d{2})?[A-Z]?)\b/gi;
interface Named { subject: string; number: string; from: number; to: number }

/** Every course named in the text that the university has, in order. known: the index's subjects. */
export const coursesIn = (text: string, known: Record<string, [number: string, ...unknown[]][]>): Named[] =>
  [...text.matchAll(COURSE)].flatMap((m) => {
    const subject = m[1].toUpperCase(), number = m[2].toUpperCase();
    return Object.hasOwn(known, subject) && known[subject].some(([n]) => n === number) ? [{ subject, number, from: m.index, to: m.index + m[0].length }] : [];
  });

/** A section's name in the schedule ("01", "B05", "T12") from each way it is written: "L01", "LEC 1", "01-LEC", and "- 01" or "01" right after the course. */
function labels(text: string): { name: string; i: number }[] {
  const two = (n: string) => n.padStart(2, "0"), KIND: Record<string, string> = { LEC: "", LAB: "B", TUT: "T", SEM: "S" };
  return [
    ...[...text.matchAll(/^(?:\s*-\s*|[ \t\xa0]+)([BTS]?\d{2})\b(?![:/]|[ \t]*-)/g)].map((m) => ({ name: m[1], i: m.index })),
    ...[...text.matchAll(/\b([LBTS])(\d{2})\b/gi)].map((m) => ({ name: m[1].toUpperCase().replace("L", "") + m[2], i: m.index })),
    ...[...text.matchAll(/\b(LEC|LAB|TUT|SEM)[A-Z]*[ \t-]*(\d{1,2})\b(?!:)/gi)].map((m) => ({ name: KIND[m[1].toUpperCase()] + two(m[2]), i: m.index })),
    ...[...text.matchAll(/\b(\d{2})[ \t]*-[ \t]*(LEC|LAB|TUT|SEM)/gi)].map((m) => ({ name: KIND[m[2].toUpperCase()] + m[1], i: m.index })),
  ];
}

/** A building's code by that and by its name. The university writes ME for the Mechanical Engineering Building. */
const codesOf = (buildings: { id: string; name: string }[]) => new Map(buildings.flatMap((b) => [[b.id, b.id], [b.name, b.id], ...(b.id === "MEB" ? [["ME", b.id]] : [])] as [string, string][]));

/** Whether a class meets in the weeks around a day; a week early counts, as a calendar may start at the term's first day. */
const runs = (s: Section, on: string) => s.meetings.some((m) => (!m.from || plusDays(m.from, -7) <= on) && (!m.to || on <= m.to));

const HOUR = /\b((?:Mo|Tu|We|Th|Fr|Sa|Su)+)\s+(\d{1,2}):(\d\d)\s*([AP]M)?/gi;
/** The place of a section from each one the text gives it, said: the words before it. With several, each by its days and start, else only the building they share: a wrong room is worse than none. */
function settle(all: { p: Place; said: string }[]): Place & { by?: Meets[] } {
  const same = (key: (p: Place) => unknown) => new Set(all.map((x) => key(x.p))).size === 1;
  if (!all.length || same((p) => `${p.at} ${p.room}`)) return all[0]?.p ?? {};
  const by = all.flatMap(({ p, said }) => [...said.matchAll(HOUR)].slice(-1).map(([, days, h, min, half]) => ({ on: "", to: "9", days, start: `${String((Number(h) % (half ? 12 : 24)) + (/p/i.test(half ?? "") ? 12 : 0)).padStart(2, "0")}:${min}`, ...p })));
  return by.length === all.length ? { ...all[0].p, by } : same((p) => p.at) ? { at: all[0].p.at } : {};
}

/** files: the subject file of each course named, by subject. terms: those not over, soonest first. buildings: every building. on: only the classes that run then. */
export function readPaste(text: string, known: Parameters<typeof coursesIn>[1], files: Record<string, SubjectFile>, terms: Term[], buildings: { id: string; name: string }[], on?: string): Read {
  const named = coursesIn(text, known), found = new Map<string, Mine>(), where = new Map<string, { p: Place; said: string }[]>(), out = new Set<string>(), hit = new Set<string>(), asked = new Set<string>();
  // a room, "SH 157" or "Scurfield Hall 157", or a building alone at the end of a line
  const codes = codesOf(buildings);
  const place = () => new RegExp(!codes.size ? "(?!)" : `\\b(${[...codes.keys()].sort((a, b) => b.length - a.length).map((x) => x.replace(/[^\w ]/g, "\\$&")).join("|")})(?:[ \\t-]?([A-Z]{0,2}\\d{1,4}[A-Z]{0,2})\\b|[ \\t]*$)`, "gm");
  // two terms can be open at once, with the same sections: the one the page names comes first
  const says = (t: Term) => text.toLowerCase().includes(t.name.toLowerCase()), order = [...terms.filter(says), ...terms.filter((t) => !says(t))];
  for (const [i, c] of named.entries()) {
    const course = `${c.subject} ${c.number}`, part = text.slice(c.to, named[i + 1]?.from), sectionsOf = (t: Term) => (files[c.subject]?.sections[c.number]?.[t.id] ?? []).filter((s) => !on || runs(s, on));
    if (/\bdropped\b/i.test(part) && !/\benrolled\b/i.test(part)) { // the portal lists those too
      for (const t of order.filter(says)) for (const s of sectionsOf(t)) out.add(keyOf(t.id, s.classNbr));
      continue;
    }
    asked.add(course);
    const places = [...part.matchAll(place())], bare = part.replace(place(), (m) => " ".repeat(m.length)); // a room "B12" is no lab
    const numbers = new Map([...part.matchAll(/\b\d{5}\b/g)].map((m) => [m[0], m.index])), names = new Map(labels(bare).map((l) => [l.name, l.i]));
    const by = (test: (s: Section) => number | undefined) => {
      for (const t of order) {
        const hits = sectionsOf(t).flatMap((s) => { const at = test(s); return at === undefined ? [] : [{ s, at }]; }).sort((a, b) => a.at - b.at);
        if (hits.length) return { t, hits };
      }
    };
    // a class number says more than a section's name, in any term
    const got = by((s) => numbers.get(String(s.classNbr))) ?? by((s) => names.get(s.section));
    if (!got) continue;
    hit.add(course);
    for (const [j, { s, at }] of got.hits.entries()) {
      const key = keyOf(got.t.id, s.classNbr), own = places.filter((p) => p.index > at && p.index < (got.hits[j + 1]?.at ?? Infinity));
      // after the first, only one with a time before it is a meeting's: the page may name other buildings
      const said = own.map((p, k) => ({ p: { at: codes.get(p[1])!, ...(p[2] && { room: p[2] }) }, said: bare.slice(k ? own[k - 1].index : at, p.index) })).filter((x, k) => !k || /\d:\d\d/.test(x.said));
      where.set(key, [...(where.get(key) ?? []), ...said]);
      found.set(key, { term: got.t.id, subject: c.subject, number: c.number, nbr: String(s.classNbr), ...settle(where.get(key)!) });
      for (const x of sectionsOf(got.t)) if (x.component === s.component) out.add(keyOf(got.t.id, x.classNbr));
    }
  }
  return { found: [...found.values()], out: [...out].filter((k) => !found.has(k)), missed: [...asked].filter((c) => !hit.has(c)) };
}

/** A class in the calendar file the student portal gives: "16232812271101-1@intrasee.studentSelfService" is course 1623281, term 2271, then the session
 *  and the section, "1" and "01". Its title alone would not do: a lab has its lecture's, and courses share some. */
const portal = ({ uid }: Event) => uid.match(/^(\d{7})(\d{4})(\S+)-\d+@intrasee\b/)?.slice(1) as [id: string, term: string, tail: string] | undefined;

/** The subjects whose files readSchedule needs. ids: loadIds. */
export const subjectsIn = (text: string, known: Parameters<typeof coursesIn>[1], ids: Record<string, string>): string[] => [...new Set((icsEvents(text) ?? [{ text, uid: "" } as Event]).flatMap((e) => {
  const p = portal(e);
  return p ? (ids[p[0]]?.split(" ")[0] ?? []) : coursesIn(e.text, known).map((c) => c.subject);
}))];

/** "Science Theatres - ST 139"; nothing for "OFF-SITE - Web-Based Section", as the schedule says that too. */
function placeIn(say: string, codes: Map<string, string>): Place {
  const last = say.split(" - ").at(-1)!.trim(), [, code, room] = last.match(/^([A-Z]+)\b\s*(.*)$/) ?? [], at = codes.get(last) ?? codes.get(code);
  return !last || /^OFF-SITE\b|\bTB[AD]\b/i.test(say) ? {} : at ? { at, ...(room && at !== codes.get(last) && { room }) } : { room: last };
}

function readPortal(e: Event, [id, term, tail]: [string, string, string], ids: Record<string, string>, files: Record<string, SubjectFile>, terms: Term[], buildings: { id: string; name: string }[]): Read {
  if (!terms.some((t) => t.id === term)) return { found: [], out: [], missed: [] };
  const [subject, number] = ids[id]?.split(" ") ?? [], all = files[subject]?.sections[number]?.[term] ?? [];
  // a session's own letter can look like a section's ("B" and "01"): the one that meets then, else the longest
  // shortcut: a session code ending in T gives 4 VTMD lectures the tutorial at their own hour; read the real codes once a file has one
  const ends = all.filter((s) => tail.length > s.section.length && tail.endsWith(s.section)).sort((a, b) => b.section.length - a.section.length), day = new Date(e.on + "T00:00Z").getUTCDay();
  const s = ends.find((s) => s.meetings.some((m) => m.start === e.start && m.days?.match(/../g)!.some((d) => DAY_NO[d] === day))) ?? ends[0];
  if (!s) return { found: [], out: [], missed: [e.title] };
  const place = placeIn(e.place, codesOf(buildings));
  return { found: [{ term, subject, number, nbr: String(s.classNbr), ...place, by: [{ on: e.on, to: e.to, days: e.days, start: e.start, ...place }] }], out: all.filter((x) => x.component === s.component).map((x) => keyOf(term, x.classNbr)), missed: [] };
}

/** A text or a calendar file. A file's events are read one by one: the portal's by their ids, any other by its words and its own day; those of a term that is over are left out. */
export function readSchedule(text: string, known: Parameters<typeof coursesIn>[1], ids: Record<string, string>, files: Record<string, SubjectFile>, terms: Term[], buildings: { id: string; name: string }[]): Read {
  const events = icsEvents(text);
  if (!events) return readPaste(text, known, files, terms, buildings);
  const all = Object.values(files).flatMap((f) => Object.values(f.sections).flatMap((by) => terms.flatMap((t) => by?.[t.id] ?? [])));
  const readWords = (e: Event): Read => {
    const r = readPaste(e.text, known, files, terms, buildings, e.on);
    // a file written here has the place first, "ST 139, Science Theatres, University of Calgary"
    const own = /@campusfinder$/.test(e.uid) ? placeIn(e.place.split(",")[0], codesOf(buildings)) : null;
    return { ...r, found: r.found.map((m) => { const { at, room, by, ...bare } = m, p = own ?? { ...(at && { at }), ...(room && { room }) }; return { ...bare, ...p, by: [{ on: e.on, to: e.to, days: e.days, start: e.start, ...p }] }; }) };
  };
  const reads = events.flatMap((e) => {
    const p = portal(e);
    if (!p && /@intrasee\b/.test(e.uid)) return [{ found: [], out: [], missed: [e.title] }]; // the portal's, in a form not seen yet
    return p ? [readPortal(e, p, ids, files, terms, buildings)] : all.some((s) => runs(s, e.on)) ? [readWords(e)] : [];
  });
  const found = new Map<string, Mine>();
  for (const m of reads.flatMap((r) => r.found)) {
    const key = keyOf(m.term, m.nbr), was = found.get(key), by = [...(was?.by ?? []), ...(m.by ?? [])];
    found.set(key, { ...(was?.at || was?.room ? was : m), ...(by.length && { by }) });
  }
  for (const [key, { by, ...m }] of found) if (new Set(by?.map((b) => `${b.at} ${b.room}`)).size < 2) found.set(key, m);
  const named = new Set([...found.values()].map((m) => `${m.subject} ${m.number}`));
  return { found: [...found.values()], out: [...new Set(reads.flatMap((r) => r.out))].filter((k) => !found.has(k)), missed: [...new Set(reads.flatMap((r) => r.missed))].filter((c) => !named.has(c)) };
}

/** What to say once a file is read: its classes we do not have, and the courses saved for its terms that it does not have, as after a drop. Those
 *  stay until removed by hand: one typed in, or with no set time, may not be in the file. before: what was saved. */
export function fileSay({ found, out, missed }: Read, before: Mine[]): string {
  const code = (m: Mine) => `${m.subject} ${m.number}`, terms = new Set(found.map((m) => m.term)), has = new Set(found.map(code));
  const left = [...new Set(before.filter((m) => terms.has(m.term) && !has.has(code(m)) && !out.includes(keyOf(m.term, m.nbr))).map(code))];
  return [missed.length && `Not in the public schedule, so not added: ${missed.join(", ")}.`, left.length && `Saved before but not in this file: ${left.join(", ")}. If you dropped ${left.length > 1 ? "them, remove them" : "it, remove it"} under All classes.`].filter(Boolean).join(" ");
}
