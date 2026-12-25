// The link of a meeting: ?meet=coffee&id=mb3k2x9q&from=MS&from=TFDL&pick=Tim Hortons @-120,60: the kind of place, when it was started,
// where each person is in the order they joined, and the place the sender saw. No server: the link is all there is. What it says is
// anyone's text, so every part is looked up in the app's own data and never shown as it came.
import { findPlace, placeText } from "../../camera/placeText.ts";
import type { Actions } from "../../ui/actions.ts";
import { recall, remember } from "../../ui/settings/labels.ts";
import { isSpot, spotName, type BuildingRef, type Hit, type Spot } from "../../ui/store.ts";

/** What can be met at: its id in a link, and the kinds of place it is (search.ts ofKind). one: "No café you can both reach…". */
export const KINDS = [
  { id: "food", label: "Food", one: "food outlet", kinds: ["food", "cafe"] },
  { id: "coffee", label: "Coffee", one: "café", kinds: ["cafe"] },
  { id: "study", label: "Study", one: "study spot", kinds: ["study"] },
  { id: "seat", label: "Any seat", one: "seat", kinds: ["study", "bench"] },
] as const;
export type KindId = (typeof KINDS)[number]["id"];
/** Where someone starts: never their exact position, but the building it is in (map/location/floorWatch.ts nearest). */
export type Start = Hit | BuildingRef;
/** People, at least and at most. */
export const MIN_STARTS = 2, MAX_STARTS = 5;
/** Longest text of one place in a link: the longest name with its spot is about 100. */
const LONG = 160;

export const startName = (s: Start) => (isSpot(s) ? spotName(s) : s.name);
export const startText = (s: Start) => (isSpot(s) ? placeText(s) : s.id);

/** id: when it was started (epoch ms), which also tells one meeting from another. */
export interface MeetLink { id: number; kind: KindId; from: string[]; pick: string | null }
export function meetQuery(m: { id: number; kind: KindId; starts: Start[]; pick: Spot | null }): string {
  return `?${new URLSearchParams([["meet", m.kind], ["id", m.id.toString(36)], ...m.starts.map((s) => ["from", startText(s)]), ...(m.pick ? [["pick", placeText(m.pick)]] : [])])}`;
}
/** Null without a meet. A kind not known is food; a time not known, or yet to come, is 0. */
export function readMeet(search: string, now = Date.now()): MeetLink | null {
  const q = new URLSearchParams(search), k = q.get("meet"), id = /^[0-9a-z]{8,9}$/.test(q.get("id") ?? "") ? parseInt(q.get("id")!, 36) : 0;
  if (k === null) return null;
  const text = (t: string | null) => (t && t.trim().length <= LONG ? t.trim() : "");
  return { id: id <= now + 3_600_000 ? id : 0, kind: KINDS.find((x) => x.id === k)?.id ?? KINDS[0].id, from: q.getAll("from").map(text).filter(Boolean).slice(0, MAX_STARTS), pick: text(q.get("pick")) || null };
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
/** m: a place this far from the link's spot is another of its name, not that one moved within its building. */
const MOVED = 100;
/** A link's start in today's data; undefined when it is gone. The app writes exact names, so a near match is another place, not this one. */
export function findStart(text: string, search: Actions["search"]): Hit | undefined {
  const building = search(text).find((h) => !isSpot(h) && same(h.id, text));
  if (building) return building;
  const h = findPlace(text, search, true), at = / @(-?\d+),(-?\d+)(?:,.+)?$/.exec(text);
  if (!h || !isSpot(h) || !same(spotName(h), at ? text.slice(0, at.index) : text)) return undefined;
  return !at || ("kind" in h && Math.hypot(h.x - +at[1], h.z - +at[2]) <= MOVED) ? h : undefined;
}

/** What a link opens for someone who said `mine` in it before (mineIn): the starts still in today's data, which one is theirs, how many of the
 *  others' are gone, and whether theirs is news to the others. */
export function openLink({ from, ...m }: MeetLink, mine: string[], search: Actions["search"]) {
  const all = withMine(from, mine), found = all.from.map((t) => findStart(t, search)), starts = found.filter((h) => !!h), own = found[all.i];
  return { ...m, starts, me: own ? starts.indexOf(own) : null, lost: found.filter((h, k) => !h && k !== all.i).length, unsent: !!own && all.from[all.i] !== from[all.i] };
}

/** The found place a link's pick names: that very one, else the one row its floor's places of that name have; undefined when it is not among them. */
export function findPick<T extends { place: Spot }>(found: T[], pick: string): T | undefined {
  const row = (t: string) => t.replace(/ @-?\d+,-?\d+/, "");
  return found.find((m) => placeText(m.place) === pick) ?? found.find((m) => row(placeText(m.place)) === row(pick));
}

const MINE = "campusfinder.meet", KEEP = 10;
/** Where this device's user said they are, per meeting, newest last: so the link that comes back opens on the answer. */
type Mine = [id: number, texts: string[]][];
function readMine(): Mine {
  try {
    const v: unknown = JSON.parse(recall(MINE) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is Mine[number] => Array.isArray(x) && typeof x[0] === "number" && Array.isArray(x[1]) && x[1].every((t: unknown) => typeof t === "string")) : [];
  } catch {
    return [];
  }
}
export const mineIn = (id: number) => (id ? readMine().find((m) => m[0] === id)?.[1] ?? [] : []);
export function noteMine(id: number, s: Start) {
  const text = startText(s), texts = mineIn(id).filter((t) => t !== text);
  remember(MINE, JSON.stringify([...readMine().filter((m) => m[0] !== id), [id, [...texts, text]]].slice(-KEEP)));
}
/** A link's places with this user's own in them: at their latest answer, whichever of theirs the link has, or added when it has none
 *  (two friends answered the same link at once). i: which one is theirs, -1 when this device has not answered or no more fit. */
export function withMine(from: string[], mine: string[]): { from: string[]; i: number } {
  const last = mine.at(-1), i = from.findIndex((t) => mine.includes(t));
  if (!last || (i < 0 && from.length >= MAX_STARTS)) return { from, i: -1 };
  return i < 0 ? { from: [...from, last], i: from.length } : { from: from.map((t, k) => (k === i ? last : t)), i };
}
