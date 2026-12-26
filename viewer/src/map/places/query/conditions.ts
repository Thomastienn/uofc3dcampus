// What a query says of a thing besides what it is: near what, for how many people, open when. Read off before its words are matched
// (search.ts): "coffee near ICT" is any café, the nearest to ICT first, and no café is called "near" or, two doors away, "ICT". Pure, so it can be tested.
import { words } from "./match.ts";
import { FILLER } from "./rank.ts";

/** q: the words left, "" when the conditions are all it says ("what is open now"). near: what it is near, as typed. open: "now", "late" or a time, "02:00". */
export interface Conditions { q: string; near?: string; seats?: number; open?: string }

const NUMBERS = ["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], N = `(\\d{1,3}|${NUMBERS.join("|")})`;
/** A word that goes on to say where. */
const WHERE = "(?=$| (?:near|nearby|close|closest|next|by|beside|around|in|on|at)\\b)";
/** "for 6 people", "200 seat", "group of 5", and "for 8" where that ends it: "for 2 hours" is a time. */
const SEATS = new RegExp(`\\b(?:for |with |seats |fits |holds )?(?:at least |about |up to )?${N}[ +-]*(?:people|persons?|ppl|students?|seats?|seaters?)\\b|\\b(?:for )?(?:a )?groups? of ${N}\\b|\\b(?:for|seats|fits|holds) ${N}${WHERE}`, "i");
/** Not "late registration" or "walk home at night". */
const LATE = /\bopen (?:late(?: at)?(?: night)?|tonight|at night|after hours)\b|\blate(?: at)? night\b/i;
/** "food at 2am", "open until midnight", "after 10:30 pm". */
const AT = /\b(?:open )?(?:(at|after|past|around|by|till?|until) )?(?:(1[0-2]|0?\d)(?:[:.]([0-5]\d))? ?([ap])\.?m\b\.?|(midnight|noon)\b)/i;
/** All night: by DEAD all but what never closes is shut. */
const NIGHT = /\b(?:open )?(?:all[ -]?night(?:er)?|overnight|24 ?(?:\/ ?7|hours?|hrs?))\b/i, DEAD = "03:00";
/** Not "open area" or "open house"; nor "open" alone, which may become one of them. */
const NOW = new RegExp(`(?<=\\S )(?:that(?:'?s| is| are) |still |currently )*open(?: (?:right )?now| today|${WHERE})|^open (?:right )?now\\b`, "i");
const NEAR = /^(.*?)\b(?:near(?:est|by)?(?: to)?|clos(?:e|er|est) to|next to|beside|around|across from)\b(.*)$/i, NEAREST_TO = /^(.*?)\b(?:nearest|closest)\b(.+?)\bto\b(.+)$/i;

/** Says nothing: "", "where is the". */
export const blank = (s: string) => words(s).every((w) => FILLER.has(w));

/** The time a match of AT says, "14:30"; until then is open the minute before it. */
function clock([, how, hour, minute, half, name]: RegExpExecArray): string {
  const at = name ? (/^noon/i.test(name) ? 720 : 0) : (+hour % 12) * 60 + (/p/i.test(half) ? 720 : 0) + +(minute ?? 0);
  const min = (at - (/^(?:till?|until)/i.test(how ?? "") ? 1 : 0) + 1440) % 1440, two = (n: number) => `${n}`.padStart(2, "0");
  return `${two(Math.floor(min / 60))}:${two(min % 60)}`;
}

export function readConditions(typed: string): Conditions {
  const c: Conditions = { q: typed.trim() };
  const off = (r: RegExp) => { const m = r.exec(c.q); if (m) c.q = (c.q.slice(0, m.index) + c.q.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim(); return m; };
  off(/\b(?:what|closing|opening) times?\b/i);
  const at = off(AT);
  if (at) c.open = clock(at);
  else if (off(NIGHT)) c.open = DEAD;
  if (off(LATE)) c.open ??= "late";
  if (off(NOW)) c.open ??= "now";
  const n = off(SEATS)?.slice(1).find(Boolean)?.toLowerCase(), seats = n ? +n || NUMBERS.indexOf(n) + 2 : 0;
  if (seats > 1) c.seats = seats;
  for (;;) {
    const to = NEAREST_TO.exec(c.q), m = to ? ["", to[1].trim() + to[2], to[3]] : NEAR.exec(c.q);
    if (!m) break;
    const what = m[1].trim(), where = m[2].trim();
    if (blank(what) && blank(where)) break;
    if (blank(what) && !c.open && !c.seats) c.q = where; // "nearest coffee near me", "what is near ICT"
    else {
      c.q = what;
      if (!blank(where)) c.near = where; // not "near me"
      break;
    }
  }
  if ((c.near || c.seats || c.open) && blank(c.q)) c.q = "";
  return c;
}
