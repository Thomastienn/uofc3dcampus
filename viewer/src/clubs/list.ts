// The student clubs (data: scripts/fetch_clubs.py; the notices' job reads them again each day, notices/feed.ts): every one seen in the
// last year, and what search finds of them. Those with a room are places too (data/places.json, kind "club").
import { loadNotices } from "../campus/facts/facts.ts";
import { termScore, words } from "../map/places/query/match.ts";
import { meaningFinder, type Meant, type Vectors } from "../map/places/query/meaning.ts";

/** seen: the month of the last Clubs Week or event that names it; place: its name in data/places.json, when a page gives it a room. */
export interface Club { name: string; seen: string; place?: string }
/** read: the day the clubs were read; week: the month of the Clubs Week whose sheets were. */
export interface ClubsFile { read: string; week: string; page: string; clubs: Club[] }
/** The Students' Union's own list, for people: a program may not read it. */
export const SU_LIST = "https://suuofc.campuslabs.ca/engage/organizations";

/** The clubs seen in the year up to `today`: a file that is no longer read must not become an archive. */
export function current(f: ClubsFile, today: string): Club[] {
  const since = `${+today.slice(0, 4) - 1}${today.slice(4, 7)}`;
  return f.clubs.filter((c) => c.seen > since);
}

let loading: Promise<ClubsFile | null> | undefined;
/** The newest list the server has, or else the one built in; null without either, and tried again on the next ask. */
export const loadClubs = () => (loading ??= loadNotices().then((n) => n?.clubs ?? fetch("/clubs.json").then((r) => r.json() as Promise<ClubsFile>))
  .catch((e) => (console.warn("no clubs", e), (loading = undefined), null)));

/** What tells a club from the others: "University of Calgary Chess Club" is Chess Club, and its initials at the end go. */
export const shortName = (name: string) => name.replace(/^(university of calgary|ucalgary|uofc|u of c|uc) (?=\S)/i, "").replace(/ \([A-Z]+\)$/, "").replace(/^./, (c) => c.toUpperCase());

/** "MS 130"; the building alone when its room is not known. */
export const roomText = (p: { floorId?: string; room?: string }) => [p.floorId?.split("/")[0], p.room].filter(Boolean).join(" ");

/** Rows in the order of the alphabet, under their first letter. */
export function byLetter<T extends { short: string }>(rows: T[]): [letter: string, T[]][] {
  const out = new Map<string, T[]>();
  for (const r of [...rows].sort((a, b) => a.short.localeCompare(b.short, "en"))) {
    const c = r.short.normalize("NFKD")[0].toUpperCase(), letter = /[A-Z]/.test(c) ? c : "#";
    out.set(letter, [...(out.get(letter) ?? []), r]);
  }
  return [...out];
}

/** Words that say "a club" and not which. */
const ANY = words("student students club clubs society societies association associations group groups uofc ucalgary");
const KEPT = 4;

/** Those of `clubs` that q names, best first; asked: q asks for clubs and names none. */
export function findClubs<T extends { name: string }>(clubs: T[], q: string): { hits: T[]; asked: boolean } {
  const all = words(q), terms = all.filter((t) => !ANY.includes(t));
  if (!terms.length) return { hits: [], asked: all.some((t) => /^clubs?$/.test(t)) };
  const scored = clubs.map((c) => {
    const w = words(c.name), s = terms.map((t) => termScore(t, w));
    return { c, s: s.every((x) => x > 0) ? s.reduce((a, x) => a + x, 0) : 0 };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || a.c.name.length - b.c.name.length);
  return { hits: scored.map((x) => x.c), asked: false };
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
/** Search's few rows of them, from three letters on: a club with a room is listed there as a place. all: how many q names, where some are left out. meanings: when none is named, those by what q means. */
export function clubRows(clubs: Club[], q: string, meanings?: ReturnType<typeof clubMeanings>): { asked: boolean; hits: Club[]; meant?: Meant; all?: number } {
  const { hits, asked } = findClubs(clubs, q), named = q.trim().length < 3 ? [] : hits.filter((c) => !c.place);
  return { asked, hits: named.slice(0, KEPT), ...(named.length > KEPT && { all: hits.length }), ...(!asked && !named.length && meanings?.(q)) };
}
