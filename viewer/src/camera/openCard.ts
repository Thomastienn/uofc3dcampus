// What a link to a card or a list (cardLink.ts) opens, found once the file it is in is here. A chunk of its own, fetched only for such a link (ui/App.tsx).
import { loadAwards, readPicked, type Award, type Picked } from "../awards/list.ts";
import type { ClubsAt } from "../clubs/ClubsPanel";
import type { CoursesAt } from "../courses/CoursesPanel";
import { loadCourses, type CourseRef } from "../courses/courses.ts";
import type { OpenDegree } from "../courses/degrees/DegreeHits";
import { KINDS as PROGRAMS, loadPrograms } from "../courses/degrees/degrees.ts";
import type { Browse } from "../courses/degrees/ProgramsPanel";
import { readTime, type Time } from "../courses/pulse/live.ts";
import { KINDS as DATES, type Kind as DateKind } from "../dates/list.ts";
import { groupDates, joinFeeds, loadEvents, onDate, type Listed } from "../events/events.ts";
import type { EventsAt } from "../events/EventsPanel";
import { sceneDate } from "../life/clock.ts";
import type { StaffAt } from "../staff/DirectoryPanel";
import { loadStaff, personId, type Person } from "../staff/staff.ts";
import { ui } from "../ui/store.ts";
import type { WorkAt } from "../workterms/WorkPanel";
import type { CardLink, ListName } from "./cardLink.ts";

/** A list as App holds it. programs' from: the courses it was opened in. award: the one open in the awards. mine: the class picked in My classes, "" for the next one. */
export type Listing = { kind: DateKind | null } | ClubsAt | { programs: Browse; from?: CoursesAt } | { awards: string; picked?: Picked; award?: Award } | { courses: CoursesAt } | { staff: StaffAt } | { book: string } | { events: EventsAt } | { mine: string } | WorkAt | "notices" | "notes";
/** What a card says of a link that opens nothing. */
export interface Miss { title: string; sub: string }
/** One of these. */
export interface Opened { course?: CourseRef; degree?: OpenDegree; event?: Listed; person?: Person; busy?: { picked: Time | null }; list?: Listing; miss?: Miss }

const miss = (title: string, sub: string): Opened => ({ miss: { title, sub } });

/** Each list at the words and the kind of its link; a kind it does not have shows all. */
const LISTED: Record<ListName, (q: string, kind?: string) => Opened> = {
  awards: (awards, kind) => ({ list: { awards, picked: readPicked(kind) } }),
  book: (book) => ({ list: { book } }),
  busy: (_, kind) => ({ busy: { picked: readTime(kind) } }),
  clubs: (club, kind) => ({ list: { club, kind } }), // the panel knows the categories, once its file is in
  courses: (q, faculty) => ({ list: { courses: { q, faculty } } }), // the panel knows the faculties, once its index is in
  dates: (_, kind) => ({ list: { kind: DATES.find((k) => k.id === kind)?.id ?? null } }),
  events: () => ({ list: { events: {} } }),
  notes: () => ({ list: "notes" }),
  notices: () => ({ list: "notices" }),
  // "SC,minor": a faculty's code or "all", a kind, or both
  programs: (q, kind = "") => ({ list: { programs: { q, faculty: kind.match(/^(?:[A-Z]+|all)\b/)?.[0], kind: PROGRAMS.find((k) => kind.split(",").includes(k.id))?.id ?? null } } }),
  staff: (q, kind) => ({ list: { staff: { q, letter: kind?.match(/^[a-z]$/)?.[0] } } }),
  work: () => ({ list: { work: "" } }),
};

/** What link l opens, or the miss to say; null when its file did not load. The buildings are in by then: an event's place is read from them. */
export async function openCard(l: CardLink): Promise<Opened | null> {
  if (l.card === "list") return LISTED[l.id](l.q ?? "", l.kind);
  if (l.card === "course") {
    const ix = await loadCourses(), [subject, number] = l.id.toUpperCase().split(/\s+/), found = ix?.subjects[subject]?.find(([n]) => n === number);
    return found ? { course: { subject, number, title: found[1] } } : ix ? miss(l.id, "This course is not in the university's list now.") : null;
  }
  if (l.card === "degree") {
    const file = await loadPrograms(), program = file?.programs.find((p) => p.code === l.id);
    // a plan renamed since: its degree still opens, at its first
    return program ? { degree: { file: file!, program, plan: Math.max(0, program.plans.findIndex((p) => p.name === l.plan)) } } : file ? miss("Degree not found", "The university's calendar does not list it now.") : null;
  }
  if (l.card === "award") {
    const file = await loadAwards(), award = file?.awards.find((a) => a.id === l.id);
    return award ? { list: { awards: "", award } } : file ? miss("Award not found", "The university does not list it now.") : null;
  }
  if (l.card === "event") {
    const store = await loadEvents();
    if (!Object.keys(store).length) return null;
    const all = groupDates(joinFeeds(store, ui.get().buildings, sceneDate(location.search).getTime())).flatMap((e) => [e, ...e.later.map((x) => onDate(e, x))]).filter((e) => e.title === l.id && e.start === l.at);
    // a host reworded since still leaves its event
    const event = all.find((e) => e.host === l.by) ?? all[0];
    return event ? { event } : miss(l.id, "This event is over, or its calendar does not list it at that time now.");
  }
  const file = await loadStaff(), person = file?.people.find((p) => personId(p) === l.id);
  return person ? { person } : file ? miss("Person not found", "The staff directory does not list them now.") : null;
}
