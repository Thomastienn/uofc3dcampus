// What can have happened to someone at a place, and how it is said. Fixed phrases, no free text: nobody can be named or insulted in one, so
// nothing has to be moderated. No DOM, no app data: the Worker loads it (keep.ts).

/** did: after "You" or "6 people". Things that happened, never an opinion of the place. */
export const WHATS = [
  { id: "lost", did: "got lost here" },
  { id: "nap", did: "fell asleep here" },
  { id: "exam", did: "crammed for an exam here" },
  { id: "friend", did: "met a friend here" },
  { id: "breath", did: "took a breather here" },
  { id: "laugh", did: "laughed a lot here" },
] as const;
export type What = (typeof WHATS)[number]["id"];
const didOf = (w: What) => WHATS.find((x) => x.id === w)!.did;
/** "Got lost here": on its button and on the map. */
export const label = (w: What) => didOf(w).replace(/^./, (c) => c.toUpperCase());

/** How many left this at the place, and the campus day of the last one ("2026-12-26"). */
export interface Row { place: string; what: What; n: number; day: string }

/** mine: the user is one of the n. */
export function say({ what, n }: Pick<Row, "what" | "n">, mine: boolean): string {
  const others = n - 1, who = !mine ? (n === 1 ? "1 person" : `${n} people`) : others < 1 ? "You" : others === 1 ? "You and 1 other" : `You and ${others} others`;
  return `${who} ${didOf(what)}`;
}

/** The rows of each place, the place with the latest first; a place's own by how many, then the latest. */
export function byPlace(rows: Row[]): [place: string, rows: Row[]][] {
  const by = new Map<string, Row[]>();
  for (const r of rows) by.set(r.place, [...(by.get(r.place) ?? []), r]);
  return [...by].map(([place, rs]) => [place, rs.sort((a, b) => b.n - a.n)]);
}

/** "today", "yesterday", "Dec 3". */
export function whenSay(day: string, today: string): string {
  const days = (Date.parse(today) - Date.parse(day)) / 864e5;
  return days <= 0 ? "today" : days === 1 ? "yesterday" : new Date(`${day}T00:00`).toLocaleDateString("en-CA", { month: "short", day: "numeric", ...(day.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }) });
}

/** A place as links name it (camera/placeText.ts), or a building's id. */
export const PLACE_MAX = 160;
/** What a phone sends to add one or take it back. id: made by the phone for this one moment alone, so no two can be told to be one person's. */
export interface Sent { id: string; place: string; what: What }
export function readSent(o: Record<string, unknown> | null): Sent | null {
  const { id, place, what } = o ?? {};
  return typeof id === "string" && /^[\w-]{22}$/.test(id) && typeof place === "string" && place && place.length <= PLACE_MAX && !/\p{C}/u.test(place) && WHATS.some((w) => w.id === what)
    ? { id, place, what: what as What } : null;
}
