// Where an event is, from the words its club typed: "ICT 122", "Mathison Hall 2nd Floor", "The Den, 2500 University
// Dr NW, Calgary". Reads only what the words say: a building with no room number stays a building, and a place not
// understood shows as typed. Pure: whether a room is on our plans is looked up when the card opens (EventPanel.tsx).
import chart from "../../../data/event_rooms.json" with { type: "json" };
import { PLACE_NAMES } from "../map/places/places.ts";
import type { RoomRef, Spot } from "../ui/store.ts";

/** b: building id; rooms: numbers typed after it, best guess first; name: what the event centre calls that room, for one it lets. other: names that may be a place search knows. */
export type Where =
  | { kind: "building"; b: string; rooms: string[]; name?: string }
  | { kind: "other"; names: string[]; off: boolean }
  | { kind: "online" }
  | { kind: "none" };

/** Other names clubs use, beside campus.json's. A room after the code: the name is that one room (data/places.json). */
const ALIASES: Record<string, string> = {
  "Hunter Student Common": "HNSC", "Hunters Students Commons": "HNSC",
  "Mac Hall": "MH", MacHall: "MH", "Math Sciences": "MS", "Math Science": "MS",
  "Kinesiology Atrium": "KNB 146C", "Kines Atrium": "KNB 146C",
  // the Dinos' venues
  "Jack Simpson Gym": "KNB 60", "Red Gym": "KNA 110", "Gold Gym": "KNA 109", "UCalgary Aquatic Centre": "KNA",
  // the performing arts halls (Reeve Theatre is a building's name). Rozsa Centre: arts.ucalgary.ca's page of the hall;
  // Block G: the university's evacuation map of RT; F101: its Alchemy 2022 page. No source gives the other two a room
  "Eckhardt-Gramatté Hall": "RC", "University Theatre": "CHG", "Matthews Theatre": "CHF 101",
};
const ONLINE = /\b(online|zoom|webinar|microsoft teams|ms teams|google meet|discord)\b|^virtual(ly)?( event| space)?$/i;
const NOWHERE = /^(tb[ad]|to be (announced|determined)|(the )?(university of calgary|ucalgary|u of c)( main)?( campus)?|(main |on )?campus)?$/i;
/** A part of a mailing address: street, city, province with postal code, country. */
const STREET = /^\d+\w?\s.*\b(NW|NE|SW|SE|Street|St|Avenue|Ave|Drive|Dr|Road|Rd|Way|Place|Pl|Lane|Ln|Blvd|Trail|Tr)\b/i;
const CITY = /^(calgary|alberta|ab|canada)?[\s,]*(ab|alberta)?[\s,]*([a-z]\d[a-z] ?\d[a-z]\d)?$/i;
/** The university's own streets, so an address there is not off campus. */
const OURS = /\b(University (Dr|Drive|Ct|Court|Gate|Way)|Campus|Collegiate|Haskayne)\b/i;

/** Letters and digits only, spaced, upper case: "Cal Wenzel" in "CAL-WENZEL". */
const flat = (s: string) => ` ${s.normalize("NFKD").replace(/[\p{M}'’]/gu, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim()} `;
/** Room numbers in order: 2 to 4 digits and perhaps a letter, not a time ("5:30"), a floor ("2nd", "level 10") or a year. */
const roomsIn = (s: string) => [...s.matchAll(/(?<![\dA-Za-z:#.]|\b(?:floor|level|lvl) ?)(\d{2,4}[A-Za-z]?)(?![\dA-Za-z:]| ?(?:am|pm|people|floor)\b)/gi)].map((m) => m[1].toUpperCase());

/** The event centre's names and what clubs type for them in one form: "Mac Hall Ballroom" is "MacEwan Ballroom", "Cassio AB" is "Cassio A & B". */
const hall = (s: string) => flat(s).replace(/ (MACHALL|MAC HALL|MACEWAN HALL) /, " MACEWAN ").replace(/ AB /, " A B ").replace(/^ THE /, " ").trim();
/** The rooms the event centre lets, by that form, longest first. */
const LET = chart.rooms.filter((r) => Object.keys(r.seats).length).flatMap((r) => [r.name, ...(PLACE_NAMES[r.name] ?? [])].map((n) => ({ name: hall(n), r })))
  .sort((a, b) => b.name.length - a.name.length);
/** The first of those rooms the parts of a text name. More words may follow a name of two or more: "North Courtyard: MSC", not "Ariel Smith". */
function letRoom(parts: string[]): Where | undefined {
  const said = parts.flatMap((p) => p.split(/\s(?:in|at)\s|(?<=\w\w)\/(?=\w\w)/i)).map(hall);
  const hit = said.map((p) => LET.find(({ name }) => p === name || (/ \w{2,}$/.test(name) && p.startsWith(`${name} `)))).find((x) => x);
  return hit && { kind: "building", b: hit.r.b, rooms: hit.r.rooms, name: hit.r.name };
}

/** text: the feed's words. tags: its categories (read.ts). buildings: id and name, from campus.json. */
export function whereIs(text: string, tags: string[], buildings: { id: string; name: string }[]): Where {
  // "Red Paperclip (near Olympic Oval)": not at the Oval
  const said = text.replace(/\(?\b(near|next to|across from|close to|behind)\b.*$/i, "").trim();
  const all = said.split(/,|\s[-–|]\s|[()]/).map((s) => s.trim()).filter(Boolean);
  const parts = all.length > 1 ? all.filter((s) => !STREET.test(s) && !CITY.test(s)) : all, street = all.find((s) => STREET.test(s));
  const rest = parts.join(", ");

  // "MS 461", "ENA03": a code and a number. Two letters only as capitals: "4 St 220" is a street
  for (const m of rest.matchAll(/(?<![A-Za-z])([A-Za-z]{2,5})[ -]?(\d{1,4}[A-Za-z]?)(?![\dA-Za-z:])/g)) {
    const b = buildings.find((x) => x.id === (m[1].length > 2 ? m[1].toUpperCase() : m[1]));
    if (b) return { kind: "building", b: b.id, rooms: [m[2].toUpperCase(), ...roomsIn(rest.slice(m.index + m[0].length))] };
  }
  const off = tags.includes("Off-Campus") || /University District/i.test(text) || (!!street && !OURS.test(street));
  const hired = off ? undefined : letRoom(parts);
  // a name, longest first: "Craigie Hall Block C" before any shorter one in it
  const names: [name: string, to: string][] = [...buildings.map((b): [string, string] => [b.name, b.id]), ...Object.entries(ALIASES)];
  names.sort((a, b) => b[0].length - a[0].length);
  const line = flat(rest);
  for (const [name, to] of names) {
    const n = flat(name), [b, room] = to.split(" ");
    // one plain word ("Administration") is a building only as a whole part
    if (!buildings.some((x) => x.id === b) || !(n.trim().includes(" ") || name === "MacHall" ? line.includes(n) : parts.some((p) => flat(p).replace(" BUILDING ", " ") === n))) continue;
    if (hired && (b === "MH" || b === "MSC")) break; // "North Courtyard, Mac Hall"
    const after = line.slice(line.indexOf(n) + n.length - 1);
    return { kind: "building", b, rooms: room ? [room] : roomsIn(after) };
  }
  if (hired) return hired;
  // a code alone: "North Courtyard: MSC"; two letters only as the whole part ("AB" is also Alberta)
  const bare = buildings.find((b) => (b.id.length > 2 ? new RegExp(`(?<![A-Za-z])${b.id}(?![A-Za-z])`).test(rest) : parts.length === 1 && parts[0] === b.id));
  if (bare) return { kind: "building", b: bare.id, rooms: [] };

  if (ONLINE.test(text) || parts.some((p) => ONLINE.test(p))) return { kind: "online" };
  if (parts.every((p) => NOWHERE.test(p)) && !(street && !OURS.test(street))) return { kind: "none" };
  return { kind: "other", names: parts, off };
}

/** How exactly a place is known, to keep the better of two copies of an event. */
export const exactness = (w: Where) => (w.kind === "building" ? (w.rooms.length ? 4 : 3) : w.kind === "other" ? 2 : w.kind === "online" ? 1 : 0);

/** Whether a room label on our plans is the number typed: "03" is "3" on some plans. */
export const sameRoom = (a: string, b: string) => a.toUpperCase().replace(/^0+/, "") === b.toUpperCase().replace(/^0+/, "");
/** The room with that number in building b, as search (its spots only) finds it; undefined when our plans have none. */
export function findRoom(search: (q: string) => Spot[], b: string, n: string): RoomRef | undefined {
  // plans write a basement room as 3, 03 or 003, and search matches the digits as written
  const bare = n.replace(/^0+/, "");
  for (const q of new Set([n, bare, bare.padStart(2, "0"), bare.padStart(3, "0")])) {
    const room = search(`${b} ${q}`).find((r): r is RoomRef => !("kind" in r) && r.b === b && sameRoom(r.room, n));
    if (room) return room;
  }
}
