// What is read again from the outside, how often and how: the only place that says so. scripts/refresh.ts runs it, and
// bake/courses.ts warns of what is due. Files come from the reader it is given.
// shortcut: every `days` is a guess; change them once the refresh reports show how often each source changes.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { matchesGlob } from "node:path";
import { plusDays, termStart, type Section } from "../src/courses/courses.ts";
import { passDue } from "../src/courses/pass/pass.ts";

export type Group = "daily" | "map" | "slow";
/** The data folder. Names are as in `files`. */
export interface Data { has(file: string): boolean; list(folder: string): string[]; read(file: string): any }
/** The reader of a folder, its path ending in a slash. */
export const dataIn = (dir: string): Data => ({
  has: (f) => existsSync(dir + f),
  list: (folder) => (existsSync(dir + folder) ? readdirSync(dir + folder).filter((f) => f.endsWith(".json")).sort().map((f) => `${folder}/${f}`) : []),
  read: (f) => JSON.parse(readFileSync(dir + f, "utf8")),
});
/** One day a source was read. of: which part of the source; read: missing when never read; days: its limit, when not the source's. */
export interface Reading { of?: string; id?: string; read?: string; days?: number }
export interface Source {
  id: string; group: Group;
  /** What it writes under data/. Without `reads`, the first one says the day it was read. */
  files: string[];
  /** It is due once it is this old. */
  days: number;
  reads?: (d: Data, today: string) => Reading[];
  /** In order, from the repo's root; `due`: the readings that are. */
  run: string[] | ((due: Reading[], today: string) => string[]);
  /** The time limit of each command. */
  minutes: number;
  /** Sources that must be read in the same run, before it. */
  needs?: string[];
  /** Lists that may lose most of their rows, and those that may lose all, by the key they are under. */
  mayShrink?: string[]; mayEmpty?: string[];
  /** Whether a file it no longer has may go. */
  mayGo?: (file: string, d: Data) => boolean;
  /** Made from what we hold, and some of that is not in git: made on every run, as nothing tells whether the last one worked. A small
   *  term leaves findings out, so its rows are not counted; and a failure is a fault of ours, so it is late at once. */
  own?: true;
}
/** A build from tracked files only, run after a source that changed one of `from`. */
export interface Derived { id: string; from: string[]; files: string[]; run: string }

const OSM_DAY ="2026-11-28"; // the OSM files did not record their day until their next fetch: the day the oldest one was committed
const age = (read: string, today: string) => Math.round((Date.parse(today) - Date.parse(read)) / 864e5);
const stem = (file: string) => file.slice(file.lastIndexOf("/") + 1, -5);
const between = (today: string, start: string, before: number, after: number) => !!start && plusDays(start, -before) <= today && today <= plusDays(start, after);

/** The terms of data/sections that are not over, with their first day; the newest when all are over. */
function terms(d: Data, today: string) {
  const all = d.list("sections").map((f) => {
    const t: { term: string; termName: string; fetchedAt: string; sections: Section[] } = d.read(f);
    return { id: t.term, name: t.termName, read: t.fetchedAt.slice(0, 10), start: termStart(t.sections), to: t.sections.flatMap((s) => s.meetings.map((m) => m.to ?? "")).sort().at(-1) ?? "" };
  });
  const open = all.filter((t) => t.to >= today);
  return open.length ? open : all.slice(-1);
}
/** A limit of a day around the start of a term. */
const atStart = (d: Data, today: string) => (terms(d, today).some((t) => between(today, t.start, 21, 21)) ? 1 : undefined);
/** The folder a fetcher keeps its pages in; a new one each month, as a page in it is never read again. */
const asked = (what: string, today: string) => `${tmpdir()}/campusfinder-${what}-${today.slice(0, 7)}`;
/** One folder for both people sources, so that the second asks for no page the first has. */
const people = (today: string) => asked("people", today);
const credited = (d: Data, file: string): string[] => d.read(file).credits.flatMap((c: { read?: string }) => c.read ?? []).sort();

/** In the order they run: the class search is slow and often down, so it comes last of its group. */
export const SOURCES: Source[] = [
  { id: "academic_dates", group: "daily", files: ["academic_dates.json"], days: 14, run: ["node scripts/fetch_academic_dates.ts"], minutes: 5,
    mayShrink: ["other"] }, // a new school year's page starts short
  { id: "pass", group: "daily", files: ["pass.json"], days: 14, run: ["python3 scripts/fetch_pass.py"], minutes: 5,
    reads: (d, today) => { const p = d.read("pass.json").schedules.at(-1), next = passDue(p.term, d.read("academic_dates.json"), today); return [{ of: next && `the ${next} schedule may be out`, read: p.fetched, days: next ? 1 : undefined }]; },
    mayShrink: ["sessions", "printed"] }, // a term that is over goes, and spring has a few of winter's courses; printed: in each session
  { id: "hours", group: "daily", files: ["hours.json"], days: 7, run: ["python3 scripts/fetch_hours.py"], minutes: 5 },
  { id: "clubs", group: "daily", files: ["clubs.json"], days: 30, run: ["python3 scripts/fetch_clubs.py"], minutes: 10,
    reads: (d) => [{ read: d.read("clubs.json").read }], mayEmpty: ["tables"] }, // a Clubs Week that is over
  { id: "transit_timetable", group: "daily", files: ["transit_timetable.json"], days: 14, run: ["python3 -I scripts/fetch_transit_timetable.py"], minutes: 10 },
  { id: "bookable", group: "daily", files: ["bookable.json"], days: 30, run: ["python3 scripts/fetch_bookable.py"], minutes: 20 },
  { id: "outlines", group: "daily", files: ["outlines.json"], days: 7, run: ["python3 scripts/fetch_outlines.py"], minutes: 20, mayEmpty: ["unread"],
    // a term's outlines come one by one, as each is approved
    reads: (d, today) => [{ read: d.read("outlines.json").fetched, days: atStart(d, today) }] },
  { id: "outline_facts", group: "daily", files: ["outline_facts.json"], days: 7, run: ["python3 scripts/fetch_outline_facts.py"], minutes: 60, needs: ["outlines"], mayEmpty: ["unread"],
    reads: (d, today) => [{ read: d.read("outline_facts.json").fetched, days: atStart(d, today) }] },
  { id: "past_outlines", group: "daily", files: ["past_outlines.json"], days: 7, run: ["python3 scripts/fetch_past_outlines.py"], minutes: 90, mayEmpty: ["unread"] },
  { id: "courses", group: "daily", files: ["courses.json"], days: 30, run: ["python3 scripts/fetch_courses.py"], minutes: 10 },
  { id: "programs", group: "daily", files: ["programs.json"], days: 30, run: ["python3 scripts/fetch_programs.py"], minutes: 15, needs: ["courses"], mayEmpty: ["unread"] },
  { id: "sections", group: "daily", files: ["sections/*.json", "offered.json", "enrolment/*.json", "seats/*.json"], days: 7, run: ["python3 scripts/fetch_sections.py --open"], minutes: 90,
    reads: (d, today) => terms(d, today).map((t) => ({ of: t.name, read: t.read, days: between(today, t.start, 21, 21) ? 1 : undefined })),
    mayGo: (file, d) => stem(file) in d.read("offered.json").terms, // a term that is over
    mayShrink: ["people"] }, // instructor_staff.json: that term's teachers go with it
  // .github/workflows/seats.yml reads the class search all day long, and the app's server the seats from it: this copies them into the build
  { id: "enrolment", group: "daily", files: ["enrolment/*.json", "seats/*.json"], days: 1, minutes: 5, mayEmpty: ["gone"],
    reads: (d, today) => terms(d, today).map((t) => ({ of: t.name, id: t.id, read: d.has(`enrolment/${t.id}.json`) ? d.read(`enrolment/${t.id}.json`).from.slice(0, 10) : undefined })),
    run: (due) => due.map((t) => `python3 scripts/build_enrolment.py ${t.id}`) },

  // after the terms they are made from; .github/actions/private brings what they read from local/
  { id: "class_buildings", group: "daily", files: ["class_buildings.json"], days: 0, run: ["python3 scripts/build_class_buildings.py"], minutes: 15, own: true },
  { id: "course_patterns", group: "daily", files: ["course_patterns.json"], days: 0, run: ["python3 scripts/build_course_patterns.py"], minutes: 15, own: true },
  { id: "busy", group: "daily", files: ["busy/*.json"], days: 0, run: ["python3 scripts/build_busy.py"], minutes: 20, own: true,
    mayGo: () => true }, // a term that is over, or no longer half full
  { id: "analysis", group: "daily", files: ["findings/{walks,rooms-and-seats,courses,growth,access-hours}.json"], days: 0, run: ["python3 scripts/build_analysis.py"], minutes: 30, own: true },

  // the pages people once copied facts out of. One that did not answer, or no longer says what we have, keeps its old day: late after 180
  { id: "page_facts", group: "map", files: ["page_facts.json", "findings/{units,labs}.json", "parking.json", "student_awards.json"], days: 7, minutes: 30, mayEmpty: ["now", "since", "gone"],
    run: ["python3 scripts/fetch_page_facts.py", "python3 scripts/build_units.py", "python3 scripts/fetch_parking.py --offline", "python3 scripts/fetch_student_awards.py --offline"],
    reads: (d) => { const f = d.read("page_facts.json"); return [{ read: f.fetched }, ...[f.pages, f.whole].flatMap((of) => Object.entries<{ read: string }>(of)).map(([url, p]) => ({ of: url, read: p.read, days: 90 }))]; } },
  // before places, which are made with its banks: no `needs`, so that places are still read when the Students' Union does not answer
  { id: "lockers", group: "map", files: ["lockers.json"], days: 7, run: ["python3 scripts/fetch_lockers.py"], minutes: 5,
    reads: (d) => [{ read: d.read("lockers.json").read }] }, // the offer and the prices change by term
  // before places too, for the same reason
  { id: "printers", group: "map", files: ["printers.json"], days: 7, run: ["python3 scripts/fetch_printers.py"], minutes: 5,
    reads: (d) => [{ read: d.read("printers.json").read }] },
  { id: "event_rooms", group: "map", files: ["event_rooms.json"], days: 90, run: ["python3 scripts/fetch_event_rooms.py"], minutes: 5 },
  { id: "places", group: "map", files: ["osm_pois.json", "places.json"], days: 7, run: ["python3 scripts/osm_places.py", "python3 scripts/fetch_places.py"], minutes: 15,
    reads: (d) => [{ read: credited(d, "places.json").at(-1) }] }, // the newest: the other days are of the pages in page_facts.json, whose new values it takes
  { id: "map_layers", group: "map", files: ["map_layers.json", "amenities.json", "parking.json", "loops.json"], days: 30, minutes: 15,
    run: ["python3 scripts/fetch_map_layers.py", "python3 scripts/fetch_amenities.py", "python3 scripts/fetch_parking.py", "python3 scripts/build_loops.py"],
    mayEmpty: ["closed"] }, // building sites end
  { id: "osm_all", group: "map", files: ["osm_all.json"], days: 60, run: ["python3 scripts/osm_all.py"], minutes: 15 },
  { id: "osm_bus", group: "map", files: ["osm_bus.json"], days: 60, run: ["python3 scripts/fetch_osm.py bus"], minutes: 15 },
  { id: "osm", group: "map", files: ["osm.json", "layout.json"], days: 180, run: ["python3 scripts/fetch_osm.py", "python3 scripts/build_layout.py"], minutes: 15 },
  { id: "osm_paths", group: "map", files: ["osm_paths.json"], days: 90, run: ["python3 scripts/fetch_osm.py paths"], minutes: 15 },
  { id: "osm_ground", group: "map", files: ["osm_ground.json"], days: 90, run: ["python3 scripts/fetch_osm.py ground"], minutes: 15 },

  { id: "city_trees", group: "map", files: ["city_trees.json", "trees.json"], days: 180, run: ["python3 scripts/fetch_city_trees.py"], minutes: 10 },
  { id: "lamps", group: "map", files: ["lamps.json"], days: 180, run: ["python3 scripts/fetch_lamps.py"], minutes: 10 },

  // public records, in the weekly group so that one that fails is asked for again within days. Those that have ended are in docs/auto-refresh.md
  { id: "city_permits", group: "map", files: ["records/city_permits.json"], days: 30, run: ["python3 scripts/fetch_city_permits.py"], minutes: 15 },
  { id: "capital_projects", group: "map", files: ["records/capital_projects.json"], days: 30, run: ["python3 scripts/fetch_capital_projects.py"], minutes: 15 },
  { id: "safety_lists", group: "map", files: ["records/aeds.json", "records/{help_phones,assembly_points,exterior_doors,washrooms_map_for_all}.json"], days: 90, run: ["python3 scripts/fetch_safety.py"], minutes: 5 },
  { id: "counts", group: "map", files: ["records/business_licences.json", "records/{traffic_volumes,bike_foot_counts,oval_reports}.json"], days: 90, run: ["python3 scripts/fetch_counts.py"], minutes: 10 },
  { id: "environment", group: "map", files: ["records/climate.json", "records/{air_and_rain,power_plant,tree_cover,wildlife}.json"], days: 90, run: ["python3 scripts/fetch_environment.py"], minutes: 45 },
  { id: "university_numbers", group: "map", files: ["records/university_numbers.json"], days: 90, run: ["python3 scripts/fetch_university_numbers.py"], minutes: 20 },
  { id: "research_totals", group: "map", files: ["records/openalex_ucalgary.json", "records/canada_research_chairs.json"], days: 90, run: (_, today) => [`python3 scripts/fetch_research_totals.py ${asked("research", today)}`], minutes: 10 },
  { id: "awards", group: "map", files: ["awards.json"], days: 180, run: ["python3 scripts/fetch_awards.py"], minutes: 15 },
  { id: "teaching_awards", group: "map", files: ["records/teaching_awards.json"], days: 90, run: ["python3 scripts/fetch_teaching_awards.py"], minutes: 5 },
  { id: "nserc", group: "map", files: ["records/nserc_ucalgary.json"], days: 180, run: (_, today) => [`python3 scripts/fetch_nserc.py ${asked("nserc", today)}`], minutes: 90 },
  { id: "hard_surface", group: "map", files: ["records/campus_parcels.json", "records/city_impervious.json"], days: 180, run: ["python3 scripts/fetch_hard_surface.py"], minutes: 30 },
  { id: "landsat", group: "map", files: ["records/landsat_greenness.json"], days: 365, run: ["python3 scripts/fetch_landsat.py"], minutes: 100 },

  { id: "facilities", group: "slow", files: ["facilities.json"], days: 90, run: ["python3 scripts/fetch_facilities.py"], minutes: 15 },
  // their deadlines close through the year
  { id: "student_awards", group: "slow", files: ["student_awards.json"], days: 30, run: ["python3 scripts/fetch_student_awards.py"], minutes: 120 },
  { id: "instructor_offices", group: "slow", files: ["instructor_offices.json"], days: 90, run: (_, today) => [`python3 scripts/fetch_instructor_offices.py ${people(today)}`], minutes: 90,
    reads: (d) => [{ read: Object.values<{ read: string }>(d.read("instructor_offices.json")).map((o) => o.read).sort()[0] }] },
  { id: "staff", group: "slow", files: ["staff.json"], days: 90, run: (_, today) => [`python3 scripts/fetch_staff.py ${people(today)}`], minutes: 270,
    reads: (d) => [{ read: d.read("staff.json").sources.profiles.read }] },
];

/** In order: a build comes after those whose files it reads. */
export const DERIVED: Derived[] = [
  { id: "instructor_staff", from: ["sections/*.json", "staff.json"], files: ["instructor_staff.json"], run: "python3 scripts/build_instructor_staff.py" },
  { id: "building_info", from: ["hours.json", "facilities.json"], files: ["building_info.json"], run: "python3 scripts/build_building_info.py" },
  { id: "history", from: ["building_info.json"], files: ["findings/history.json"], run: "python3 scripts/build_history.py" },
  { id: "osm_facts", from: ["osm_all.json", "osm.json", "layout.json", "places.json", "amenities.json", "parking.json"], files: ["osm_facts.json"], run: "python3 scripts/osm_facts.py" },
  { id: "safety", from: ["osm_all.json", "osm.json", "layout.json", "parking.json", "records/{aeds,help_phones,assembly_points,exterior_doors,washrooms_map_for_all}.json"], files: ["findings/safety.json"], run: "python3 scripts/build_safety.py" },
  { id: "land", from: ["osm_all.json", "records/{landsat_greenness,city_impervious,campus_parcels}.json"], files: ["findings/land.json"], run: "python3 scripts/build_land.py" },
  { id: "works", from: ["records/city_permits.json"], files: ["findings/works.json"], run: "python3 scripts/build_works.py" },
  { id: "planned", from: ["records/{capital_projects,city_permits}.json"], files: ["findings/planned.json"], run: "python3 scripts/build_planned.py" },
  { id: "street_counts", from: ["records/{business_licences,traffic_volumes,bike_foot_counts,oval_reports}.json"], files: ["findings/counts.json"], run: "python3 scripts/build_counts.py" },
  { id: "environment_lines", from: ["records/{climate,air_and_rain,power_plant,tree_cover,wildlife}.json"], files: ["findings/{climate-and-air,power,canopy,wildlife}.json"], run: "python3 scripts/build_environment.py" },
  { id: "people_and_money", from: ["records/university_numbers.json"], files: ["findings/people-and-money.json"], run: "python3 scripts/build_people_and_money.py" },
  { id: "research", from: ["instructor_offices.json", "records/{nserc_ucalgary,openalex_ucalgary,canada_research_chairs}.json"], files: ["findings/research.json"], run: "python3 scripts/build_research.py" },
  { id: "teaching_award_lines", from: ["records/teaching_awards.json"], files: ["findings/teaching-awards.json"], run: "python3 scripts/build_teaching_awards.py" },
  { id: "sources", from: ["**"], files: ["sources.json"], run: "python3 scripts/build_sources.py" },
];

export const inFiles = (file: string, files: string[]) => files.some((f) => matchesGlob(file, f));

/** The age, in days, past which a source is late. What is read daily is wrong within days, so it gets 3; the rest twice its limit or 10 days past it, whichever is longer. */
const lateAfter = (days: number) => (days === 1 ? 3 : Math.max(2 * days, days + 10));

/** A source on a day. why: what makes it due, missing when it is not; due: the readings to renew, all when none is due (a run by name,
 *  or for a source that needs it); read, age, days: of the part that is the most overdue; late: a part is older than lateAfter. */
export interface State { source: Source; why?: string; due: Reading[]; read?: string; age?: number; days: number; late: boolean }

function state(source: Source, d: Data, today: string): State {
  if (source.own) return { source, due: [], why: "made on every run", days: 0, late: false };
  const f = source.files[0];
  const day = () => { const x = d.read(f); return (x.fetched ?? x.fetchedAt ?? x.read ?? OSM_DAY).slice(0, 10) as string; };
  const readings: Reading[] = !f.includes("*") && !d.has(f) ? [{}] : source.reads?.(d, today) ?? [{ read: day() }];
  const parts = readings.map((r) => ({ ...r, days: r.days ?? source.days, age: r.read === undefined ? undefined : age(r.read, today) }));
  const over = (r: (typeof parts)[number]) => (r.age === undefined ? Infinity : r.age - r.days);
  const due = parts.filter((r) => over(r) >= 0), worst = [...parts].sort((a, b) => over(b) - over(a))[0];
  const say = (r: (typeof parts)[number]) => `${r.of ? `${r.of}: ` : ""}${r.age === undefined ? "never read" : `read ${r.age} days ago, limit ${r.days}`}`;
  return { source, due: due.length ? due : parts, why: parts.length ? due.map(say).join("; ") || undefined : "never read", read: worst?.read, age: worst?.age, days: worst?.days ?? source.days,
    late: parts.some((r) => r.age !== undefined && r.age > lateAfter(r.days)) };
}

/** Every source of the table on a day, in its order. One that a due source needs is due with it. */
export function states(table: Source[], d: Data, today: string): State[] {
  const all = table.map((s) => state(s, d, today));
  for (const x of all) if (x.why) for (const s of all) if (!s.why && x.source.needs?.includes(s.source.id)) s.why = `${x.source.id} needs it`;
  return all;
}

/** What only a person can bring up to date, and what is not in git: each with what to do, when that is due. */
export function reminders(d: Data, today: string): string[] {
  const old = (what: string, read: string, limit: number, todo: string) => (age(read, today) > limit ? [`${what} was read ${age(read, today)} days ago: ${todo}`] : []);
  // a term ahead may have none yet (build_busy.py ready)
  const stale = terms(d, today).filter((t) => t.to >= today && d.has(`enrolment/${t.id}.json`) && (d.has(`busy/${t.id}.json`) ? d.read(`busy/${t.id}.json`).credits[0].read !== d.read(`enrolment/${t.id}.json`).from.slice(0, 10) : t.start <= today));
  return [
    // its terms forbid republishing: it is not in git, and the deploy fetches it
    ...(d.has("dining.json") ? old("data/dining.json", d.read("dining.json").fetched, 30, "run python3 scripts/fetch_dining.py") : []),
    ...stale.map((t) => `data/busy/${t.id}.json is not from the latest enrolment of ${t.name}: run python3 scripts/build_busy.py`),
  ];
}
