// The student clubs (data: scripts/fetch_clubs.py; the notices' job reads them again each day, notices/feed.ts): every one on the Students'
// Union's list, and what search finds of them. Those with a room are places too (data/places.json, kind "club").
import { dayText } from "../dates/list.ts";
import { termScore, words } from "../map/places/query/match.ts";
import { meaningFinder, type Meant, type Vectors } from "../map/places/query/meaning.ts";

/** A table on one day of a Clubs Week. courtyard: "North" or "South", where the sheet says it. */
export interface Table { day: string; table: number; courtyard?: string }
/** seen: the month the list, or for the student media a Clubs Week, last had it; place: its name in data/places.json, when a page gives it a room. The rest is
 *  missing for the media, and for all in a file from before 2026-12-30. about: what it does in its own words; kinds: the categories it is under; page: its own on ClubHub. */
export interface Club { name: string; seen: string; place?: string; short?: string; about?: string; kinds?: string[]; page?: string; tables?: Table[] }
/** read: the day the clubs were read; week: the month of the last Clubs Week's sheets, which page links to. */
export interface ClubsFile { read: string; week: string; page: string; clubs: Club[] }
/** The Students' Union's own list, for people. */
export const SU_LIST = "https://suuofc.campuslabs.ca/engage/organizations";

/** The clubs seen in the year up to `today`: a file that is no longer read must not become an archive. */
export function current(f: ClubsFile, today: string): Club[] {
  const since = `${+today.slice(0, 4) - 1}${today.slice(4, 7)}`;
  return f.clubs.filter((c) => c.seen > since);
}

let loading: Promise<ClubsFile | null> | undefined;
const read = async (url: string) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(10e3) }), f = r.ok ? await r.json() as ClubsFile : null;
  return f ?? Promise.reject(new Error(`${url} ${r.status}`));
};
/** Whether it is from before the clubs said what they do: the server has such a file until the job has run once with the new reader. */
export const isOld = (f: ClubsFile) => !f.clubs.some((c) => c.page);
/** The newest list the server has, or else the one built in; null without either, and tried again on the next ask. */
export const loadClubs = () => (loading ??= read("/api/clubs").then((f) => (isOld(f) ? read("/clubs.json").catch(() => f) : f), () => read("/clubs.json"))
  .catch((e) => (console.warn("no clubs", e), (loading = undefined), null)));

/** What tells a club from the others: "University of Calgary Chess Club" is Chess Club, and its initials at the end go. */
export const shortName = (name: string) => name.replace(/^(university of calgary|ucalgary|uofc|u of c|uc) (?=\S)/i, "").replace(/ \([A-Z]+\)$/, "").replace(/^./, (c) => c.toUpperCase());

/** The categories the clubs are under, in the order of the alphabet, with how many each has. */
export function kindsOf(clubs: Pick<Club, "kinds">[]): [kind: string, clubs: number][] {
  const n = new Map<string, number>();
  for (const k of clubs.flatMap((c) => c.kinds ?? [])) n.set(k, (n.get(k) ?? 0) + 1);
  return [...n].sort(([a], [b]) => a.localeCompare(b, "en"));
}

/** Its tables from `today` on: "At Clubs Week on Mon, Jan 18, table 12, North Courtyard"; none once the week is over. */
export const atWeek = (tables: Table[] = [], today: string) => tables.filter((t) => t.day >= today)
  .map((t) => `At Clubs Week ${t.day === today ? "today" : `on ${dayText(t.day)}`}, table ${t.table}${t.courtyard ? `, ${t.courtyard} Courtyard` : ""}`);

/** "MS 130"; the building alone when its room is not known. */
export const roomText = (p: { floorId?: string; room?: string }) => [p.floorId?.split("/")[0], p.room].filter(Boolean).join(" ");

/** Rows in the order of the alphabet, under their first letter. */
export function byLetter<T extends { label: string }>(rows: T[]): [letter: string, T[]][] {
  const out = new Map<string, T[]>();
  for (const r of [...rows].sort((a, b) => a.label.localeCompare(b.label, "en"))) {
    const c = r.label.normalize("NFKD")[0].toUpperCase(), letter = /[A-Z]/.test(c) ? c : "#";
    out.set(letter, [...(out.get(letter) ?? []), r]);
  }
  return [...out];
}

/** Words that say "a club" and not which. */
const ANY = words("student students club clubs society societies association associations group groups uofc ucalgary a an and about for in of on that the to who with");
/** Words that most clubs say of themselves. */
const COMMON = words("calgary campus community communities member members university");
const KEPT = 4;

type Said = Pick<Club, "name" | "short" | "about" | "kinds">;
/** A club's words, split once: the list is searched at every letter. */
const split = new WeakMap<Said, { name: string[]; short: string[]; told: string[] }>();
function wordsOf(c: Said) {
  const had = split.get(c), w = had ?? { name: words(c.name), short: words(c.short ?? ""), told: words([c.about, ...(c.kinds ?? [])].join(" ")) };
  if (!had) split.set(c, w);
  return w;
}
/** Whether what a club says of itself has the word, in any of its forms: "volunteering" and volunteers, "dance" and dancing. */
function tells(told: string[], term: string): boolean {
  if (COMMON.includes(term)) return false;
  const stem = term.replace(/(?:ing|ers?|e?s|e)$/, "");
  return told.some((w) => w === term || (term.length > 3 && w.startsWith(stem.length > 3 ? stem : term)));
}

/** Those of `clubs` that q names, best first, then those that say they do it; named: how many are the first. asked: q asks for clubs and says no more. */
export function findClubs<T extends Said>(clubs: T[], q: string): { hits: T[]; named: number; asked: boolean } {
  const all = words(q), terms = all.filter((t) => !ANY.includes(t));
  if (!terms.length) return { hits: [], named: 0, asked: all.some((t) => /^clubs?$/.test(t)) };
  const scored = clubs.map((c) => {
    const { name, short, told } = wordsOf(c), s = terms.map((t) => Math.max(termScore(t, name), termScore(t, short)));
    return { c, named: s.every((x) => x > 0), s: s.reduce((a, x) => a + x, 0), fits: s.every((x, i) => x > 0 || tells(told, terms[i])) };
  }).filter((x) => x.fits).sort((a, b) => +b.named - +a.named || b.s - a.s || a.c.name.length - b.c.name.length);
  return { hits: scored.map((x) => x.c), named: scored.filter((x) => x.named).length, asked: false };
}
/** What a name or a search says besides "a club here". */
const own = (s: string) => words(s.replace(/\b(?:university of calgary|u of c|calgary)\b/gi, " ")).filter((t) => !ANY.includes(t)).join(" ");
/** A club is a guess from SURE, or from ASKED when the search asks for one; at most TWO, the second at most GAP under the first. */
const SURE = 0.65, ASKED = 0.5, TWO = 2, GAP = 0.1;
/** Finds the clubs whose name means about what a query does: "board games" is near the Tabletop Club. */
export function clubMeanings(clubs: Club[], vectors: Vectors) {
  const about = meaningFinder(clubs.map((c) => [c.name, own(c.name)]), vectors), by = new Map(clubs.map((c) => [c.name, c]));
  return (q: string): { hits: Club[]; meant: Meant } | null => {
    const asked = /\b(?:clubs?|society|societies|team)\b/i.test(q), all = [...about(own(q))].filter(([, { fit }]) => fit >= (asked ? ASKED : SURE)).sort((a, b) => b[1].fit - a[1].fit);
    return all.length ? { hits: all.filter(([, { fit }]) => fit >= all[0][1].fit - GAP).slice(0, TWO).map(([name]) => by.get(name)!), meant: { fit: all[0][1].fit, asked } } : null;
  };
}
/** Search's few rows of them, from three letters on: a club with a room is listed there as a place when q names it. typed: q names the first; all: how many q finds,
 *  where some are left out. meanings: when it finds none, those by what q means. top: it asks for such a club ("dance club") and none it names is among the places. */
export function clubRows(clubs: Club[], q: string, meanings?: ReturnType<typeof clubMeanings>): { asked: boolean; typed: boolean; top: boolean; hits: Club[]; meant?: Meant; all?: number } {
  const { hits, named, asked } = findClubs(clubs, q), rows = q.trim().length < 3 ? [] : hits.filter((c, i) => i >= named || !c.place);
  return { asked, typed: !!rows.length && hits.indexOf(rows[0]) < named, top: !!rows.length && /\S\s+clubs?\s*$/i.test(q) && !hits.some((c, i) => i < named && c.place), hits: rows.slice(0, KEPT), ...(rows.length > KEPT && { all: hits.length }), ...(!asked && !rows.length && meanings?.(q)) };
}
