// A note: one line someone leaves at a place for whoever comes next, for good. What one may hold, which places take one, and whose card shows it.
// No DOM, no app data: the Worker (keep.ts) and the build (pages/share.ts) load it.

const PLACE_MAX = 160;
export const NOTE_MAX = 140;
/** n: its number, as the owner's `npm run notes` lists it. day: the campus day it was left ("2026-12-26"). */
export interface Note { n: number; place: string; text: string; day: string }
/** id: made by the phone for this one note, so only that phone can take it back. */
export interface Sent { id: string; place: string; text: string }

/** One line, without the marks nobody sees: they could hide a link from the rules, or turn the words around for readers and not for the model.
 *  The one that joins emoji into one stays there. */
export const tidy = (text: string) => text.replace(/(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F])\u200D|(?!\u200D)\p{Cf}/gu, "").replace(/\s+/g, " ").trim();

/** What is wrong with a tidied note, "" when nothing is: links and ways to reach someone never go up, whatever the model says. */
export function wrong(text: string): string {
  if (text.length > NOTE_MAX) return `Keep it under ${NOTE_MAX} letters.`;
  // a phone number: 9 digits or more, or 555-0182; two years are neither
  if (/\S+@\S+\.\S+|(^|\s)@\w/.test(text) || /(\d[\s().-]*){9,}|\b\d{3}[\s.-]?\d{4}\b/.test(text)) return "Leave out emails, phone numbers and account names.";
  // "Thank you.Me too" is no link
  if (/https?:|www\.|\b[\w-]+\.(com|net|org)\b/i.test(text) || /\b[\w-]+\.(ca|io|gg|me|ly|co)\b/.test(text)) return "Notes take no links.";
  return "";
}

/** A posted note, tidied; null when it is not one. */
export function readSent(o: Record<string, unknown> | null): Sent | null {
  const { id, place, text } = o ?? {};
  if (typeof id !== "string" || !/^[\w-]{22}$/.test(id) || typeof place !== "string" || !place || place.length > PLACE_MAX || /\p{C}/u.test(place) || typeof text !== "string") return null;
  const line = tidy(text);
  return line && !/[\p{Cc}\p{Co}\p{Cs}]/u.test(line) && !wrong(line) ? { id, place, text: line } : null;
}

/** "Dec 2026": a note is read years on. */
export const month = (day: string) => new Date(`${day}T00:00`).toLocaleDateString("en-CA", { month: "short", year: "numeric" });

/** A place's latest note, and how many it has. */
export interface Latest extends Note { count: number }
/** Some notes of a card, the latest first. more: there are older ones. */
export interface Page { notes: Note[]; more: boolean }

/** Rooms many people use. Offices, rooms people live in and washrooms take no notes: a few people would be known by them. */
const SHARED = /^(CLAS|LCTR|SMNR|LAB|OPEN AREA|THEATRE|READING ROOM|STUDENT LOUNGE|ART STUDIO|(COMPUTER|MULTIMEDIA|WET|INSTRUCTIONAL) LAB|STUDIO.*)$/;
export const isShared = (type?: string | null) => SHARED.test(type ?? "");
/** Outdoors several of a kind have one name, and a note would show on all of them (find.test.ts holds this to data/places.json). */
const MANY = new Set(["Bike repair stand", "Campus map board", "Defibrillator (AED)", "Emergency phone", "Motorcycle parking", "Outdoor seating", "Parking pay station", "Picnic table", "Playground", "Post box", "Smoking area"]);
/** A place of the map as its notes are kept: "Good Earth @MSC/F02", "Spire @" outdoors; null for one that takes none. Its name and floor, not its
 *  spot: notes stay for years, and a spot moves a metre with a new survey. Two of a name on one floor share theirs. */
export const placeKey = (name: string, floorId?: string | null) => (!floorId && MANY.has(name) ? null : `${name} @${floorId ?? ""}`);

/** The building a place is in, "" outdoors: "ICT" and its room "ICT 114" say it, "Good Earth @MSC/F02" by its floor. */
export const buildingOf = (place: string) => (place.includes(" @") ? /@([^@/]+)\/[^@]*$/.exec(place)?.[1] ?? "" : place.split(" ")[0]);
/** Whether a card shows the notes of `place`: its own, and on a building's those of all in it. */
export const shownOn = (card: string, place: string) => place === card || buildingOf(place) === card;
/** "ICT 114", "Good Earth": a place without its floor. */
export const nameOf = (place: string) => place.replace(/ @.*$/, "");
/** The floor in it, "" outdoors. */
export const floorOf = (place: string) => / @(.*)$/.exec(place)?.[1] ?? "";
