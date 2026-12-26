// A note: one line someone leaves at a place for whoever comes next, for good. What one may hold, and how notes and moments share a place's one
// bubble on the map and one row in the list. No DOM, no app data: the Worker loads it (keep.ts).
import { byPlace, label, PLACE_MAX, say, type Row, type What } from "../moments/list.ts";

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

/** What a place shows in one line: its latest note, else what happened to most people there. short: the same beside a count, on the map. n: how many notes, or people. */
export interface Left { place: string; note: boolean; text: string; short: string; n: number; day: string }
/** The places with a note first, the latest first, then those with moments only. */
export function left(notes: Note[], rows: Row[], isMine: (place: string, what: What) => boolean): Left[] {
  const by = new Map<string, Left>();
  for (const x of [...notes].sort((a, b) => b.n - a.n)) {
    const was = by.get(x.place);
    if (was) was.n++;
    else by.set(x.place, { place: x.place, note: true, text: x.text, short: x.text, n: 1, day: x.day });
  }
  for (const [place, rs] of byPlace(rows))
    if (!by.has(place)) by.set(place, { place, note: false, text: say(rs[0], isMine(place, rs[0].what)), short: label(rs[0].what), n: rs[0].n, day: rs.map((r) => r.day).sort().at(-1)! });
  return [...by.values()];
}
