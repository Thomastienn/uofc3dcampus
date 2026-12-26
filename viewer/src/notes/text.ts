// A note: one line someone leaves at a place for whoever comes next, for good. What one may hold, and whose card shows it.
// No DOM, no app data: the Worker loads it (keep.ts).

/** A place as links name it (camera/placeText.ts), or a building's id. */
const PLACE_MAX = 160;
export const NOTE_MAX = 140;
/** n: its number, as the owner's `npm run notes` lists it. day: the campus day it was left ("2026-12-26"). */
export interface Note { n: number; place: string; text: string; day: string }
/** id: made by the phone for this one note, so only that phone can take it back. */
export interface Sent { id: string; place: string; text: string }

/** What is wrong with a note as typed, "" when nothing is: links and ways to reach someone never go up, whatever the model says. */
export function wrong(text: string): string {
  if (text.length > NOTE_MAX) return `Keep it under ${NOTE_MAX} letters.`;
  if (/\S+@\S+\.\S+|(^|\s)@\w/.test(text) || /(\d[\s().-]*){7,}/.test(text)) return "Leave out emails, phone numbers and account names.";
  if (/https?:|www\.|\b[\w-]+\.(com|ca|net|org|io|gg|me|ly|co)\b/i.test(text)) return "Notes take no links.";
  return "";
}

/** A posted note, its spaces tidied; null when it is not one. */
export function readSent(o: Record<string, unknown> | null): Sent | null {
  const { id, place, text } = o ?? {};
  if (typeof id !== "string" || !/^[\w-]{22}$/.test(id) || typeof place !== "string" || !place || place.length > PLACE_MAX || /\p{C}/u.test(place) || typeof text !== "string") return null;
  const line = text.replace(/\s+/g, " ").trim();
  return line && !/[\p{Cc}\p{Co}\p{Cs}]/u.test(line) && !wrong(line) ? { id, place, text: line } : null;
}

/** "Dec 2026": a note is read years on. */
export const month = (day: string) => new Date(`${day}T00:00`).toLocaleDateString("en-CA", { month: "short", year: "numeric" });

/** A place's latest note, and how many it has. */
export interface Latest extends Note { count: number }
/** Some notes of a card, the latest first. more: there are older ones. */
export interface Page { notes: Note[]; more: boolean }

/** The building a place is in, "" outdoors: "ICT" and its room "ICT 114" say it, "Good Earth @1,2,MSC/F02" by its floor. */
export const buildingOf = (place: string) => (place.includes(" @") ? /,([^,/]+)\/[^,]*$/.exec(place)?.[1] ?? "" : place.split(" ")[0]);
/** Whether a card shows the notes of `place`: its own, and on a building's those of all in it. */
export const shownOn = (card: string, place: string) => place === card || buildingOf(place) === card;
/** "ICT 114", "Good Earth": a place without its spot. */
export const nameOf = (place: string) => place.replace(/ @.*$/, "");
