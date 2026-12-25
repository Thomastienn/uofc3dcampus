// The link of a meeting, ?meet=<id>: the id opens its room (room.ts), which holds the rest. Also what this device remembers of it, so a reload
// or a tab the phone threw away comes back as the same person, and their name.
import { placeText } from "../../camera/placeText.ts";
import { recall, remember } from "../../ui/settings/labels.ts";
import type { Spot } from "../../ui/store.ts";
import { cleanName, SECRET, type At, type Someone } from "./room/talk.ts";

export const meetQuery = (id: string) => `?meet=${id}`;
/** Null without a meet; an id that cannot be one is "", which no room answers to. */
export function readMeet(search: string): string | null {
  const id = new URLSearchParams(search).get("meet");
  return id === null || SECRET.test(id) ? id : "";
}
/** 128 random bits for a link, or for the key of a phone. */
export const secret = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");

export const nameOf = (p: Someone, you: number | null) => (p.n === you ? "You" : p.name || `Person ${p.n}`);

/** What stands on a person's disc: the first letter of their name, else their number. */
export const letter = (p: Pick<Someone, "n" | "name">) => (p.name ? [...p.name][0].toUpperCase() : `${p.n}`);

/** The found place a room's pick names: that very one, else the one row its floor's places of that name have; undefined when it is not among them. */
export function findPick<T extends { place: Spot }>(found: T[], pick: string): T | undefined {
  const row = (t: string) => t.replace(/ @-?\d+,-?\d+/, "");
  return found.find((m) => placeText(m.place) === pick) ?? found.find((m) => row(placeText(m.place)) === row(pick));
}

const MINE = "campusfinder.meet", NAME = "campusfinder.meet.name";
/** The meeting this device shares in. key: what its room knows the user by. still: the place they picked in place of the phone's own position. */
export interface Mine { id: string; key: string; until: number; still: At | null }
export function mine(now = Date.now()): Mine | null {
  try {
    const m = JSON.parse(recall(MINE) ?? "null") as Mine | null;
    return m && SECRET.test(m.id) && SECRET.test(m.key) && m.until > now ? { id: m.id, key: m.key, until: m.until, still: m.still ?? null } : null;
  } catch {
    return null;
  }
}
export function noteMine(m: Mine | null) {
  remember(MINE, JSON.stringify(m));
  try { sessionStorage.setItem(MINE, m?.id ?? ""); } catch {} // blocked: a reload asks again
}
/** The meeting this very tab shared in when it was reloaded, or thrown away by the phone and opened again. */
export function left(): string | null {
  try {
    const m = mine();
    return m && sessionStorage.getItem(MINE) === m.id ? m.id : null;
  } catch {
    return null;
  }
}
export const myName = () => cleanName(recall(NAME));
export const noteName = (name: string) => remember(NAME, name);
