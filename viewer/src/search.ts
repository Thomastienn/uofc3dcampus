// Search: every building, loaded room, map place and water point has names, category words and a context
// (query/pool.ts), each query word scored against them by match.ts. Best first; match.ts scores in a few coarse
// steps, so among equal matches (every Tim Hortons, every room 110, every washroom) the nearest is first. A kind's
// category words (WORDS in map/places/places.ts and map/places/amenities.ts) find it: "coffee" cafés, "toilet"
// washrooms. A category word matches every one of its kind alike, whatever their names say, so "water" lists every
// water point and "coffee" every café nearest first. Query words match across all of it: "craigie 110", "washroom es",
// "coffee msc". rank.ts says what goes first: what people look for on a map. A building is also found by a unit inside it (data/building_info.json): "nickle galleries" lists the
// Taylor Family Digital Library, saying why in its sub. find, for the search card, reads near what, for how many and open when off a query
// first (query/conditions.ts), and guesses what one is for that no name or kind here says (query/needs.ts).
import { addDays } from "./booking/slots.ts";
import type { CampusScene } from "./campus/scene";
import { campusIso, fromCampusIso } from "./campus/facts/hours/hours.ts";
import { hitAt, routeClock } from "./campus/facts/hours/spotHours.ts";
import { MAIN } from "./campus/sites.ts";
import { away } from "./map/places/amenities.ts";
import { located } from "./map/location/gps.ts";
import { blank, readConditions } from "./map/places/query/conditions.ts";
import { TWO_TYPOS, words } from "./map/places/query/match.ts";
import { SMALL } from "./map/places/query/meaning.ts";
import { SURE, type needFinder, type Need } from "./map/places/query/needs.ts";
import { OPENS } from "./map/places/places.ts";
import { campusPool, isKind, type Item } from "./map/places/query/pool.ts";
import { FILLER, onlyWithin, readQuery, score, wholly } from "./map/places/query/rank.ts";
import { hitKey, isSpot, spotName, ui, type Hit } from "./ui/store.ts";

/** What search lists for a query. maybe: guesses at what it is for (query/needs.ts); hits: what its words match; asked: the conditions
 *  both are listed by (query/conditions.ts), in words: "near MacEwan Hall, open ones first". fit: how well a guess fits, 1 when its phrase says the same.
 *  why: by hitKey, the phrase a row of maybe was guessed by, where that helps to recognise it. */
export interface Results { maybe: Hit[]; hits: Hit[]; asked?: string; fit?: number; why?: Map<string, string> }

/** Results shown at most, and of those found only by the building they are in: "scurfield" is not 49 corridors; FEW of a guess. */
const MAX = 50, MAX_WITHIN = 12, FEW = 8;
/** Of a guess, the rows of each need, and those above what the words match. */
const EACH = 3, OVER = 4;
/** A need that finds things of more names than this is a kind of place, which its rows say: every café is for "latte". */
const NAMES = 3;
/** A guess that fits this well goes above what is found only by a typo. */
const TYPO = 0.7;
/** The searches for a query that says nothing but a condition: "what is open now", and for "room for 6 people" those for a group first, in this order. */
const ANY = { open: ["food", "gym", "shop", "library"], seats: ["breakout room", "conversation pod", "meeting room", "conference room", "seminar room", "classroom", "lecture theatre"] };
/** When what is asked for "late" should be open. */
const LATE = "21:00";
/** A result on another campus than the one in view goes under equal ones here: "health" is the clinic before Foothills. */
const AWAY = 2.5;
/** What run looks for: the words of q, nearest from first, with so many seats, those open then first; asked: these in words. */
interface Ask { q: string; from?: Item; seats?: number; open?: Date; asked?: string }
/** One match: how far it is, and its place among equal ones, the lowest first. */
type Row = [e: Item, m: number, order: number];

/** q names a kind of place and nothing else: "lift" is the elevators, not a "place to lift". */
const kindOnly = (q: string) => words(q).every((w) => SMALL.has(w) || isKind(w));
/** Whether q names the building e by whole words of its names, two run together too: MacEwan is "mac ewan" (match.ts words). */
const named = (e: Item, q: string) => e.rank === "building" && readQuery(q).terms.every((t) => FILLER.has(t) || e.keys.some((k) => k.some((w, i) => w === t || w + k[i + 1] === t)));
/** A query of what to study: no place is in "major in business". */
const SUBJECT = /\b(?:class(?:es)?|courses?|major|minor|degree|masters?|phd)\b/i;
/** 0 for what is open at t, 1 where it is not known, as of a café with only its building's hours, 2 for what is closed. */
function shut(h: Hit, t: Date): number {
  const { state, building } = hitAt(h, t);
  return state === "closed" ? 2 : state === "unknown" || (building && "kind" in h && OPENS.has(h.kind)) ? 1 : 0;
}

/** target: the view's centre on the ground, where distances measure from when nothing else says. */
export function campusSearch(campus: CampusScene, target: () => { x: number; z: number }) {
  const { pool, isCode, ...filled } = campusPool(campus);

  /** Where distances measure from: the GPS fix on campus, else the picked place, the selected building, the view's centre. */
  function origin(): [number, number] {
    const { gps, place } = ui.get(), p = located();
    if (gps.fixed && !gps.msg && p) return [p.x, p.z];
    if (place && "kind" in place) return [place.x, place.z];
    const r = place && campus.resolve(place);
    if (r) return [r[2][1], r[2][2]];
    if (campus.current) return campus.current.entry.center;
    const t = target();
    return [t.x, t.z];
  }

  /** What matches an ask, best first. spotsOnly: rooms and places, no buildings, left out before the cut to MAX. best: only those
   *  matching as well as the first, so Show all on map pins ES's washrooms for "washroom es", not the weaker ones under;
   *  all of them, not cut to MAX: a pin each costs little, and a missing one reads as none there.
   *  tries: how many typos a word may have, the next only when nothing matches with fewer. loose: things some of the words match, the most words first. */
  function run({ q, from, seats = 0, open }: Ask, spotsOnly: boolean, best: boolean, tries = [0, 1, 2], loose = false): Row[] {
    if (!q.trim()) return [];
    const [ax, az] = from ? [from.x, from.z] : origin(), es = spotsOnly || seats ? pool().filter((e) => (!spotsOnly || (e.rank !== "building" && e.rank !== "unit")) && (e.seats ?? 0) >= seats) : pool();
    const query = readQuery(q), hits: [...row: Row, score: number, rank: number][] = [], here = from ? from.site ?? MAIN : ui.get().campus || MAIN;
    const near = (e: Item) => (e.site ?? MAIN) === here || query.terms.includes(words(e.site ?? MAIN)[0]); // "foothills" asks for that campus
    // among equal matches the open ones, if asked for, then the fewest seats that are enough, unless near something, then the nearest
    const order = (e: Item, m: number) => (open ? shut(e.make(""), open) * 1e9 : 0) + (seats && !from ? e.seats! * 1e5 : 0) + m;
    query.codes = new Set(query.terms.filter((t, i, ts) => isCode(t) && ts[i + 1]?.length !== 1)); // "eng a" is Engineering Block A
    for (const typos of tries) {
      if (hits.length || (typos > 1 && !query.terms.some((t) => t.length >= TWO_TYPOS))) break;
      for (const e of es) {
        const s = score(e, query, typos, loose), m = s && Math.hypot(e.x - ax, e.z - az);
        if (s) hits.push([e, m, order(e, m), s, near(e) || onlyWithin(s) ? s : s - AWAY]);
      }
    }
    hits.sort((a, b) => b[4] - a[4] || a[2] - b[2]);
    // a building lists once: as itself, or else by its best-matching unit
    const listed = new Set<string>(), once = hits.filter(([e]) => !e.id || (!listed.has(e.id) && !!listed.add(e.id)));
    let within = 0;
    return (best ? once.filter((h) => h[3] === once[0][3])
      : once.filter((h) => spotsOnly || query.floor || !onlyWithin(h[3]) || within++ < MAX_WITHIN).slice(0, MAX)).map(([e, m, o]) => [e, m, o]);
  }
  /** One row per key, the first: picking either opens the same thing, and two rows with one key never leave the list again. from: what they are near. */
  function rows(found: Row[], from?: Item): Hit[] {
    const seen = new Set<string>(), h = from?.make(""), by = h ? ` from ${isSpot(h) ? spotName(h) : h.id}` : "";
    return found.map(([e, m]) => e.make(away(m) + by)).filter((x) => !seen.has(hitKey(x)) && !!seen.add(hitKey(x)));
  }
  /** What matches every word of q. */
  const search = (q: string, spotsOnly = false, best = false) => rows(run({ q }, spotsOnly, best));

  /** a, nearest e first. */
  function nearTo(a: Ask, e: Item): Ask {
    const h = e.make("");
    return { ...a, from: e, asked: [`near ${isSpot(h) ? spotName(h) : h.name}`, a.asked].filter(Boolean).join(", ") };
  }
  /** q with its conditions read off; as typed when what it should be near is not found. */
  function ask(typed: string): Ask {
    const { q, near, seats, open } = readConditions(typed), from = near ? run({ q: near }, false, true)[0]?.[0] : undefined;
    if (near && !from) return { q: typed };
    const a: Ask = { q, seats, asked: seats ? `with ${seats} seats or more` : "" };
    if (open) {
      // later than LATE, and until morning, "late" is now
      const now = routeClock(), [day, time] = campusIso(now).split("T"), at = open === "now" ? "" : open !== "late" ? open : time > "05:00" && time < LATE ? LATE : "";
      a.open = at ? fromCampusIso(`${at > time.slice(0, 5) ? day : addDays(day, 1)}T${at}`) : now;
      a.asked = [a.asked, at ? `open at ${at} first` : "open ones first"].filter(Boolean).join(", ");
    }
    return from ? nearTo(a, from) : a;
  }
  /** "coffee at the gym" as "coffee near the gym", where its end is the name of a building or a kind of place and nothing else: not "help in person". */
  function inAsNear(q: string): string | undefined {
    const [, what, where] = /^(.+) (?:in|at|inside) (.+)$/i.exec(q) ?? [];
    if (!what || blank(what) || blank(where) || SUBJECT.test(q)) return;
    const at = run({ q: where }, false, true, [0])[0]?.[0];
    return at && (named(at, where) || (at.rank === "place" && readQuery(where).terms.every((t) => FILLER.has(t) || isKind(t)))) ? `${what} near ${where}` : undefined;
  }
  /** What look finds for q with its conditions read off, or else for q as typed. A phrase may hold such words itself: "late night pizza".
   *  "in" and "by" are near only when it finds nothing as typed: "bike rack by the library", not "art by" someone. nearFirst: "in" is read so first. */
  function met(q: string, look: (a: Ask) => Results, nearFirst = false): Results {
    const first: Ask = needs?.exact(q).length ? { q } : ask(q), at = inAsNear(q), near = at ? [ask(at)] : [];
    const asks = [...(nearFirst ? near : []), first, ...(first.q === q ? [] : [{ q }]), ...(nearFirst ? [] : near), ...(/ by /i.test(q) ? [ask(q.replace(/ by /i, " near "))] : [])];
    return asks.reduce<Results | null>((r, a) => (r && (r.maybe.length || r.hits.length) ? r : look(a)), null)!;
  }

  /** The phrases for what people need (data/needs_manual.json); none until they are in. */
  let needs: ReturnType<typeof needFinder> | undefined;
  const but = (hits: Hit[], of: Hit[]) => { const keys = new Set(of.map(hitKey)); return hits.filter((h) => !keys.has(hitKey(h))); };
  /** What a need's own search finds, by a's conditions. by: its phrase, where that says more than the rows do. */
  function own(need: Need, a: Ask, spotsOnly: boolean) {
    const found = run({ ...a, q: need.key }, spotsOnly, true, [0]), hits = rows(found, a.from);
    return { found, hits, by: needs!.tells(need) && new Set(hits.map((h) => (isSpot(h) ? spotName(h) : h.name))).size <= NAMES ? need.by : undefined };
  }
  type Own = ReturnType<typeof own>;
  /** Results' why. A row goes by the first of owns that finds it, the best need, and has none where that one's phrase is not shown. */
  function reasons(maybe: Hit[], owns: Own[]): Map<string, string> {
    const why = new Map<string, string>();
    for (const k of maybe.map(hitKey)) {
      const by = owns.find((o) => o.hits.some((h) => hitKey(h) === k))?.by;
      if (by) why.set(k, by);
    }
    return why;
  }
  /** What several searches find, as one. */
  const together = (all: Row[][]) => all.flat().sort((x, y) => x[2] - y[2]);
  /** The rows of a guess: a few of each need, the best need's first, until there are FEW. best: all of the needs the card has rows of, for the map. */
  function guessed(found: Need[], a: Ask, spotsOnly: boolean, best: boolean): { maybe: Hit[]; owns: Own[] } {
    let out: Hit[] = [], few = 0;
    const owns: Own[] = [];
    for (const need of found) {
      const o = own(need, a, false), more = but(o.hits, out);
      owns.push(o);
      out = [...out, ...(best ? more : more.slice(0, EACH))];
      if ((few += Math.min(more.length, EACH)) >= FEW) break;
    }
    return { maybe: (best ? out : out.slice(0, FEW)).filter((h) => !spotsOnly || isSpot(h)), owns };
  }
  /** search, by the conditions q has besides, and with what it may be for: hits match its words, maybe is a guess, to list apart, above them: by a phrase
   *  that says the same ("latte"), or by one near enough where the words match only parts of names, or only with a typo. */
  const find = (q: string, spotsOnly = false, best = false): Results => met(q, (a) => {
    const { asked } = a;
    if (!a.q) {
      const all = (a.seats ? ANY.seats : ANY.open).map((q) => run({ ...a, q }, spotsOnly, true, [0]));
      return { maybe: [], hits: rows(a.seats ? all.flat() : together(all), a.from).slice(0, best ? undefined : MAX), asked };
    }
    const got = run(a, spotsOnly, best, [0]), typed = rows(got, a.from), exact = (needs?.exact(a.q, kindOnly(a.q)) ?? []).map((n) => own(n, a, spotsOnly)), same = rows(together(exact.map((o) => o.found)), a.from);
    if (same.length) {
      // what the words find first is no guess: "computer" lists the computer labs
      const maybe = (typed.length && but(typed.slice(0, 1), same).length ? same : but(same, typed)).slice(0, best ? undefined : FEW);
      return { maybe, hits: but(typed, maybe), asked, why: reasons(maybe, exact) };
    }
    const odd = needs?.odd(a.q) ?? true, hits = typed.length || !odd ? typed : rows(run(a, spotsOnly, best, [1, 2]), a.from);
    // no guess where the words name the first hit whole, nor above a word that may be mistyped
    const may = hits.length && !(typed.length && (odd || wholly(got[0][0], readQuery(a.q)))) ? needs?.maybe(a.q) ?? [] : [];
    const { maybe: over, owns } = guessed(may[0]?.fit >= (typed.length ? SURE : TYPO) && (!spotsOnly || find(q).maybe.length) ? may : [], a, spotsOnly, best);
    // nor where both find the same
    const maybe = but(over.slice(0, 3), hits.slice(0, 3)).length < Math.min(over.length, 3) ? [] : over.slice(0, best ? undefined : OVER);
    return { maybe, hits: but(hits, maybe), asked, why: reasons(maybe, owns) };
  });
  /** For when find has nothing: maybe by what q means or says, with typos also with a word misspelled, or else, with loose, hits: what matches
   *  the most of its words. */
  const guess = (q: string, loose = true, typos = true, spotsOnly = false, best = false): Results => met(q, (a) => {
    const all = needs?.maybe(a.q, typos) ?? [], rest = (!a.from && all.find((n) => n.rest)?.rest) || "";
    const at = rest ? run({ q: rest }, false, true, [0])[0]?.[0] : undefined, inIt = at && named(at, rest);
    // "latte mac hall": the need is guessed without the building's words
    const by = inIt ? nearTo({ ...a, q: words(a.q).filter((w) => !rest.split(" ").includes(w)).join(" ") }, at) : a, may = inIt ? needs!.maybe(by.q, typos) : all;
    const { maybe, owns } = guessed(may, by, spotsOnly, best);
    return { maybe, why: reasons(maybe, owns), fit: may[0]?.fit, hits: maybe.length || !loose || blank(by.q) ? [] : rows(run(by, spotsOnly, best, [0], true), by.from), asked: by.asked };
  }, true);
  /** What a list someone picks from shows for q: find's, or a guess; best: only the first kind of them. What
   *  takes the first hit unseen (a link's place, an office's room) must not take a guess: search. */
  function closest(q: string, spotsOnly = false, best = false): Hit[] {
    const sure = find(q, spotsOnly, best), { maybe, hits } = sure.maybe.length || sure.hits.length ? sure : guess(q, true, true, spotsOnly, best);
    return best && maybe.length ? maybe : [...maybe, ...hits];
  }

  return {
    ...filled,
    search,
    find,
    guess,
    closest,
    /** data/needs_manual.json and what its words mean (query/needs.ts), once search is first used; without it find has no maybe. */
    setNeeds: (n: ReturnType<typeof needFinder>) => void (needs = n),
  };
}
