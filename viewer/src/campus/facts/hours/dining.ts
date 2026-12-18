// Food outlet hours from the dining operator's own pages (data/dining.json, scripts/fetch_dining.py): a standard week and
// dated special periods (Block Week, holidays), each with OSM opening_hours per meal period. Which map places an outlet is,
// and the label the operator shows ("Closed during Block Week"). Pure (no DOM, no store).
import type { Changed } from "./changed.ts";
import { campusClock } from "./hours.ts";
import type { OpenState } from "./closed.ts";

/** One schedule of an outlet as given: `standard`, or `special` from start_date to end_date (YYYY-MM-DD, campus days). */
export interface Schedule { id: string; name: string; type: "standard" | "special"; start_date?: string; end_date?: string; meal_periods: { meal_period: string; opening_hours: string }[] }
/** data/dining.json: each outlet's page record as given (only the parts read here are typed). changed: the standard week a refetch replaced. */
export interface Dining {
  source: string; fetched: string; note: string;
  outlets: { changed?: Changed<Schedule>; url: string; location: { aemAttributes: { name: string; hoursOfOperation: { schedule: Schedule[] } }; commerceAttributes: { url_key: string } } }[];
}

/** Map places (data/places.json ids) each outlet is, matched by hand, a guess kept apart from the operator's record: the
 *  fetch's own building guess is off for some (its lat/lon puts The Landing on RC, Haskayne Food Hall on MSC). Haskayne Food
 *  Hall is Mathison Hall's stations the operator's page names (not Quick Eats: its page says open 24/7). Starbucks Bookstore:
 *  the Starbucks by the bookstore (MSC 176B). Tim Hortons Express has no map place. */
export const PLACES: Record<string, string[]> = {
  "the-landing": ["the-landing-dc"],
  "haskayne-food-hall": ["the-hot-seat-mth", "the-market-phil-sebastian-mth", "the-exchange-d-o-p-mth"],
  "starbucks-bookstore": ["starbucks-msc"],
  "starbucks-yamnuska-hall": ["starbucks-yamnuska-hall"],
  "tim-hortons-macewan-hall": ["tim-hortons-mh"],
  "true-eats-macewan-hall": ["true-eats-mh"],
};

const DAYS: Record<string, number> = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };
type Span = [number, number]; // minutes past midnight, open to close
const min = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);

/** One OSM opening_hours string ("Mo-Th 07:00-17:00; Fr 07:00-16:00; Sa-Su off") as each week day's spans; a later rule
 *  replaces an earlier one for its days, as OSM reads them; a day not named is undefined. "" is no rule. null: not understood. */
export function openingHours(s: string): (Span[] | undefined)[] | null {
  const out: (Span[] | undefined)[] = Array(7).fill(undefined);
  for (const rule of s.split(";").map((x) => x.trim()).filter(Boolean)) {
    const m = /^(\w\w)(?:-(\w\w))? (off|\d\d:\d\d-\d\d:\d\d(?:,\d\d:\d\d-\d\d:\d\d)*)$/.exec(rule);
    if (!m || DAYS[m[1]] === undefined || (m[2] && DAYS[m[2]] === undefined)) return null;
    const spans: Span[] = m[3] === "off" ? [] : m[3].split(",").map((t) => [min(t), min(t.slice(6))]);
    for (let d = DAYS[m[1]]; ; d = (d + 1) % 7) {
      out[d] = spans;
      if (d === DAYS[m[2] ?? m[1]]) break;
    }
  }
  return out;
}

/** The schedule in force on a campus day: the special period around it with the fewest days (Labour Day inside Summer), else standard. */
export function scheduleOn(ss: Schedule[], day: string): Schedule | undefined {
  const len = (x: Schedule) => Date.parse(x.end_date!) - Date.parse(x.start_date!);
  const special = ss.filter((x) => x.type === "special" && x.start_date && x.end_date && x.start_date <= day && day <= x.end_date).sort((a, b) => len(a) - len(b));
  return special[0] ?? ss.find((x) => x.type === "standard");
}

/** A day's spans from a schedule: every meal period together; null when a period is not understood or none names the day. */
function spansOn(x: Schedule, wd: number): Span[] | null {
  const all = x.meal_periods.map((p) => openingHours(p.opening_hours));
  if (all.some((w) => !w) || all.every((w) => w![wd] === undefined)) return null;
  return all.flatMap((w) => w![wd] ?? []);
}

/** A moment's campus day, YYYY-MM-DD. */
export const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Edmonton" }).format(d);

/** An outlet at `at`: open (until it closes) or closed (until it opens, within a week), and `label`, the special period that
 *  closes it all that day ("Block Week"), as the operator names it. Unknown when that day's hours are not understood. */
export function outletAt(ss: Schedule[], at: Date): OpenState & { label: string | null } {
  const { day: wd, min: now } = campusClock(at), x = scheduleOn(ss, ymd(at)), today = x && spansOn(x, wd);
  const label = x?.type === "special" && today?.length === 0 ? x.name : null;
  if (!today) return { state: "unknown", until: null, label };
  // shortcut: minutes are added to `at` as they are, so a change across a daylight saving switch is an hour off (as closed.ts)
  const later = (m: number) => new Date(at.getTime() + (m - now) * 60_000);
  const open = today.filter(([a, b]) => now >= a && now < b);
  if (open.length) {
    let end = Math.max(...open.map((s) => s[1]));
    for (let more = true; more; ) { // meal periods back to back (lunch till 16:00, dinner from 16:00) are one opening
      more = false;
      for (const [a, b] of today) if (a <= end && b > end) (end = b), (more = true);
    }
    return { state: "open", until: later(end), label };
  }
  for (let k = 0; k < 8; k++) {
    const d = new Date(at.getTime() + k * 86_400_000), y = scheduleOn(ss, ymd(d)), spans = k ? y && spansOn(y, (wd + k) % 7) : today;
    const next = spans?.filter(([a]) => k || a > now).map(([a]) => a);
    if (next?.length) return { state: "closed", until: later(k * 1440 + Math.min(...next)), label };
  }
  return { state: "closed", until: null, label };
}

const hhmm = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Edmonton", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
const weekday = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Edmonton", weekday: "short" }).format(d);
/** A state at `at` in two parts, what it is and until when: "Open" + "until 19:00", "Closed" + "opens Mon 07:00" (`when` "" when not known);
 *  `building`: the hours are the building's, not the place's own ("Building open"); `say`: the library's words for a closed day ("Closed for exams"); null when unknown (nothing is said). */
export function openParts(s: OpenState & { label?: string | null; building?: boolean; say?: string }, at: Date): { open: boolean; state: string; when: string } | null {
  if (s.state === "unknown") return null;
  const open = s.state === "open", time = s.until && (ymd(s.until) === ymd(at) ? hhmm(s.until) : `${weekday(s.until)} ${hhmm(s.until)}`);
  const state = open ? (s.building ? "Building open" : "Open") : s.say ?? (s.label ? `Closed during ${s.label}` : s.building ? "Building closed" : "Closed");
  return { open, state, when: time ? `${open ? "until" : "opens"} ${time}` : "" };
}

/** The same in a few words for a list row: "Open until 19:00", "Closed · opens Mon 07:00", "Closed during Block Week". */
export function openSay(s: Parameters<typeof openParts>[0], at: Date): string | null {
  const p = openParts(s, at);
  return p && (p.when ? `${p.state}${p.open ? " " : " · "}${p.when}` : p.state);
}
