// The pages about one topic across campus: food, study spots, parking and academic dates. Pure.
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import { byMonth, dateRows, whenText } from "../dates/list.ts";
import { inside } from "../geometry.ts";
import type { Amenities } from "../map/places/amenities.ts";
import { PAGE } from "../dates/read.ts";
import { lotName, type Parking } from "../map/places/parking/parking.ts";
import type { Place, Places } from "../map/places/places.ts";
import { buildingPath, count, whereSay, type Building } from "./building.ts";
import { day, esc, link, mapLink, table, type Page } from "./page.ts";

const credits = (places: Places, shown: Place[]) => places.credits.filter((c) => shown.some((p) => p.source === c.what));
/** Where a place is, for a list with no column heads to say what is not stated. */
const floorOf = (p: Place) => (p.floorId ? whereSay(p) : "Floor not stated");
const newest = (ds: (string | undefined)[]) => ds.filter((d) => d !== undefined).sort().at(-1)!;

/** One list of places under their building, buildings by name; those in none last. row: a place's name, floor and one thing more. */
function byBuilding(ps: Place[], all: Building[], row: (p: Place) => [name: string, where: string, more: string]): string {
  const names = [...all].sort((a, b) => a.name.localeCompare(b.name));
  const part = (id: string | null, head: string) => {
    const mine = ps.filter((p) => p.b === id);
    return mine.length ? `<section class="group"${id ? ` id="${id}"` : ""}><h2>${head}</h2><ul>${mine.map((p) => { const [name, ...rest] = row(p); return `<li>${name}${rest.map((x) => ` <span>${x}</span>`).join("")}</li>`; }).join("")}</ul></section>` : "";
  };
  return [...names.map((b) => part(b.id, link(buildingPath(b.id), `${b.name} (${b.id})`))), part(null, "Elsewhere on campus")].join("");
}

export function foodPage(places: Places, all: Building[]): Page {
  const ps = places.places.filter((p) => p.kind === "food" || p.kind === "cafe"), sources = credits(places, ps);
  return {
    path: "/food/", title: "Food and coffee at the University of Calgary: every outlet by building",
    description: `Where to eat at UCalgary: ${ps.length} food and coffee outlets by building and floor, with Tim Hortons, Starbucks, Good Earth and the Mac Hall food court.`,
    h1: "Food and coffee on campus",
    body: `<p>${ps.length} places to eat or get coffee at the University of Calgary. Opening hours change with the term, so they are on each place's card on the map.</p>
${byBuilding(ps, all, (p) => [mapLink({ place: p.name }, p.name), floorOf(p), p.kind === "cafe" ? "Coffee" : "Food"])}`,
    line: `${ps.length} food and coffee outlets by building and floor`, read: newest(sources.map((c) => c.read)), sources,
  };
}

export function studyPage(places: Places, all: Building[]): Page {
  const ps = places.places.filter((p) => p.kind === "study"), sources = credits(places, ps);
  const seats = ps.reduce((n, p) => n + (Number(p.attrs?.CAPACITY) || 0), 0), n = new Set(ps.map((p) => p.b)).size;
  return {
    path: "/study/", title: "Study spots at the University of Calgary: seats by building and floor",
    description: `${ps.length} places to study at UCalgary in ${n} buildings, with the floor, room number and seats where the university lists them.`,
    h1: "Study spots on campus",
    body: `<p>${ps.length} study spots in ${n} buildings, with ${seats.toLocaleString("en-CA")} listed seats. ${mapLink({ b: "TFDL" }, "The library's card on the map")} says how full each floor of the Taylor Family Digital Library is now.</p>
${byBuilding(ps, all, (p) => [esc(p.name), floorOf(p), p.attrs?.CAPACITY != null ? count(Number(p.attrs.CAPACITY), "seat") : "Seats not stated"])}`,
    line: `${ps.length} study spots by building, with floor, room and seats where listed`, read: newest(sources.map((c) => c.read)), sources,
  };
}

export function parkingPage(p: Parking, { closed = [], credits: from }: Pick<Amenities, "closed" | "credits">): Page {
  const shut = (l: Parking["lots"][number]) => closed.find(({ ring }) => inside([l.x, l.z], ring))?.note;
  const lots = [...p.lots].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  const open = lots.filter((l) => !shut(l) && l.kinds.some((k) => k.public !== "no")).length;
  return {
    path: "/parking/", title: `University of Calgary parking: lots, who can park and ${p.ratesYear} rates`,
    description: `${lots.length} UCalgary parking lots and parkades. ${open} have public parking. Hourly and daily rates and permit costs for ${p.ratesYear}.`,
    h1: "Parking on campus",
    body: `<p>${open} of the ${lots.length} lots and parkades have public parking at least some of the time. Rates are for ${esc(p.ratesYear)}, checked ${day(p.checked)}.</p>
<ul>${p.payment.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
${table(["Lot", "Who can park, and rates"], lots.map((l) => [mapLink({ place: lotName(l) }, lotName(l)), (shut(l) ? `Closed: ${esc(shut(l)!)}<br>` : "") + (
    l.kinds.map((k) => esc(k.detail + (k.rate ? `: ${k.rate}` : ""))).join("<br>") || esc(l.attrs?.DETAILS ?? "Not stated"))]))}`,
    line: `${lots.length} parking lots with who can park and ${p.ratesYear} rates`, read: p.checked, sources: [...p.credits, ...(lots.some(shut) ? from.filter((c) => c.what === "Construction areas") : [])],
  };
}

export function datesPage(a: AcademicDates): Page {
  const rows = dateRows(a), years = a.covers.map((d) => d.slice(0, 4)).join("-");
  return {
    path: "/dates/", title: `University of Calgary academic dates ${years}: terms, exams, breaks`,
    description: `UCalgary academic calendar ${years}: first and last day of classes, final exams, reading week, holidays, and enrolment, fee and graduation dates.`,
    h1: `Academic dates ${years}`,
    body: `<p>As the Registrar's page printed them on ${day(a.fetched)}. A date can change, so check ${link(PAGE, "the Registrar's page")} for deadlines. ${link("/api/dates.ics", "Subscribe to the calendar")}, which is read again about every 6 hours.</p>
${byMonth(rows, a.covers[0]).map(([month, rs]) => `<h2>${esc(month)}</h2>${table(["When", "What", "Term"], rs.map((r) => [esc(whenText(r)), esc(r.text), esc(r.term ?? "")]))}`).join("")}`,
    line: `term, exam, holiday, enrolment and fee dates for ${years}`, read: a.fetched, sources: a.credits.map((c) => ({ ...c, read: a.fetched })),
  };
}
