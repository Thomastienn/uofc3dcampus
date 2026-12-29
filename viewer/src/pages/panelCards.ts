// What a chat shows for a link that opens a card or a list of the panel (camera/cardLink.ts): a course, degree or award by its name and a line
// about it, a list by what it holds. An event, a person and the words of a search come from the link itself, which anyone can write: they are
// never shown. bake/pages.ts writes the names and lines to dist/share/<file>.json; the Worker reads the one a link needs. Pure.
import type { Award } from "../awards/list.ts";
import type { CardLink, ListName } from "../camera/cardLink.ts";
import type { Course } from "../courses/courses.ts";
import type { Kind, Program } from "../courses/degrees/degrees.ts";
import type { Thing } from "./share.ts";

/** One file: the name and line of each course, degree or award by its id in a link. plans: a degree's, by name. */
export type Says = Record<string, { name: string; say: string; plans?: string[] }>;

/** The file with what l opens, without dist/share/ and .json; null for a link that needs none. Courses have one per subject, so that one link reads some KB, not 1.5 MB. */
export function saysFile(l: CardLink | null): string | null {
  if (l?.card === "course") return /^([A-Z]+) /.test(l.id.toUpperCase()) ? `courses/${l.id.toUpperCase().split(" ")[0]}` : null;
  return l?.card === "degree" ? "degrees" : l?.card === "award" ? "awards" : null;
}

const SAY = 150;
/** The start of a text's first paragraph, cut at a word. */
export function start(text: string): string {
  const all = text.trim().split(/\n/)[0].replace(/\s+/g, " ").trim();
  if (all.length <= SAY) return /[.!?]$/.test(all) || !all ? all : `${all}.`;
  return `${all.slice(0, SAY + 1).replace(/\s\S*$/, "").replace(/[\s.,;:–-]+$/, "")}…`;
}

const KIND: Record<Kind, string> = {
  degree: "Undergraduate degree", minor: "Minor", certificate: "Certificate or diploma", master: "Master’s degree", doctor: "Doctoral degree", specialization: "Graduate specialization",
};

/** Every file by its name, as saysFile gives it. */
export function saysFiles(courses: Course[], programs: Program[], awards: Award[]): Record<string, Says> {
  const files: Record<string, Says> = {
    degrees: Object.fromEntries(programs.map((p) => [p.code, { name: p.name, say: `${p.kind ? KIND[p.kind] : "Program"} at the University of Calgary.`, ...(p.plans.length && { plans: p.plans.map((x) => x.name) }) }])),
    awards: Object.fromEntries(awards.map((a) => [a.id, { name: a.name, say: a.value ? `Student award. Value: ${a.value.replace(/\.$/, "")}.` : "Student award." }])),
  };
  for (const c of courses) (files[`courses/${c.subject}`] ??= {})[`${c.subject} ${c.number}`] = { name: `${c.subject} ${c.number}: ${c.title}`, say: start(c.description) || "Course at the University of Calgary." };
  return files;
}

const LIST: Record<ListName, [name: string, say: string]> = {
  awards: ["Scholarships and awards", "Scholarships, bursaries and prizes for undergraduates."],
  book: ["Book a room", "Library rooms and spaces you can book, and when they are free."],
  busy: ["How busy is campus?", "How many students have class through the day."],
  clubs: ["Student clubs", "The clubs at the University of Calgary, by name and interest."],
  courses: ["Courses", "Courses at the University of Calgary."],
  dates: ["University dates", "Deadlines, holidays and exam periods from the Registrar."],
  events: ["What’s on", "Public events by clubs and the university."],
  notes: ["Notes", "Short notes people left at places on campus."],
  notices: ["Notices", "Closures and announcements from the university."],
  programs: ["Programs and degrees", "Undergraduate, graduate and certificate programs at the University of Calgary."],
  staff: ["Staff directory", "The public staff directory of the University of Calgary."],
  work: ["Co-op and internships", "Work as part of a degree, and how to apply."],
};

/** says: the file saysFile names. null for an id that is not in it. */
export function panelCard(l: CardLink, says: Says): Thing | null {
  const tap = "Tap to see more in the campus map app.";
  if (l.card === "list") return { name: LIST[l.id][0], say: LIST[l.id][1], tap };
  if (l.card === "event") return { name: "An event at the University of Calgary", say: "See when and where it is.", tap };
  if (l.card === "person") return { name: "Someone in the staff directory", say: "The public staff directory of the University of Calgary.", tap };
  const id = l.card === "course" ? l.id.toUpperCase() : l.id;
  if (!Object.hasOwn(says, id)) return null;
  const { name, say, plans } = says[id], plan = l.card === "degree" && plans?.find((p) => p === l.plan);
  return { name, say: plan ? `${say} Plan: ${plan}.` : say, tap };
}
