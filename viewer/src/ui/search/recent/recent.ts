// What someone lately did, newest first, saved in one localStorage key: the Recent rows under the empty search field (RecentList.tsx), and the
// first starts Directions offers (route/start/suggest.ts). Two ways in. Chosen: picked in search, or a route walked out; each stays. Looked at:
// opened by a tap on the map or in a list; only the last one stays, so browsing never pushes out what was chosen.
// Names and keys only: each is found again in today's data, so one that is gone is not offered. The user's own position is never saved.
import { cardQuery, type CardLink } from "../../../camera/cardLink.ts";
import type { RouteLink } from "../../../camera/link";
import { findPlace, placeText } from "../../../camera/placeText.ts";
import { recall, remember } from "../../settings/labels.ts";
import { hitKey, isSpot, spotName, type BuildingRef, type Hit, type Spot } from "../../store.ts";

type Search = (q: string, spotsOnly?: boolean, best?: boolean) => Hit[];
interface Place { name: string; key: string }
/** from: "" for where the user is, asked again each time. listed: the stops in their order, not the shortest one. */
export interface RouteDone { route: RouteLink & { listed?: boolean } }
/** A search whose places were pinned on the map. guess: as guesses at what it is for (UIState.shown). */
export interface Pinned { find: string; guess?: boolean }
/** A course, degree, award, event or staff card, or a list opened at some words. ends: ms, when an event is over. */
export interface CardSeen { card: CardLink; name: string; sub?: string; ends?: number }
export type Recent = Place | RouteDone | Pinned | CardSeen;
type Kept = Recent & { looked?: true };

export const RECENT_KEY = "campusfinder.recent";
const KEEP = 20;

const isText = (v: unknown): v is string => typeof v === "string";
function whole(r: any): r is Kept {
  if (isText(r?.route?.from)) return Array.isArray(r.route.to) && r.route.to.length > 0 && r.route.to.every(isText);
  return isText(r?.find) || (isText(r?.name) && (isText(r.key) || (isText(r.card?.card) && isText(r.card.id))));
}

/** One per thing: doing it again moves it up. */
export const recentId = (r: Recent) =>
  "key" in r ? r.key : "route" in r ? `route/${JSON.stringify([r.route.from, r.route.to, r.route.loop])}` : "find" in r ? `find/${r.find.trim().toLowerCase()}` : cardQuery(r.card);

/** What was saved; none when it is missing or bad. An event that is over is left out. */
export function readRecent(saved = recall(RECENT_KEY), now = Date.now()): Kept[] {
  try {
    const v: unknown = JSON.parse(saved ?? "[]");
    return Array.isArray(v) ? v.filter(whole).filter((r) => !("card" in r && r.ends !== undefined && r.ends < now)).slice(0, KEEP) : [];
  } catch {
    return [];
  }
}
const save = (all: Kept[]) => remember(RECENT_KEY, JSON.stringify(all.slice(0, KEEP)));
export const clearRecent = () => save([]);

const but = (r: Recent) => readRecent().filter((x) => recentId(x) !== recentId(r));
/** Remember r as chosen. */
export const note = (r: Recent) => save([{ ...r, looked: undefined }, ...but(r)]); // a row done again was maybe only looked at
/** r leads nowhere any more. */
export const forget = (r: Recent) => save(but(r));
/** Remember r as looked at, in place of the last one that was; what was chosen before stays as it is. */
export function noteLooked(r: Recent) {
  const all = readRecent(), id = recentId(r);
  if (!all.some((x) => !x.looked && recentId(x) === id)) save([{ ...r, looked: true }, ...all.filter((x) => !x.looked)]);
}

const isHere = (h: Spot | BuildingRef) => isSpot(h) && "kind" in h && h.kind === "here";
/** A place or building, to note; null for the user's own position. */
export const placeDone = (h: Spot | BuildingRef): Recent | null => (isHere(h) ? null : { name: isSpot(h) ? spotName(h) : h.name, key: hitKey(h) });
export const notePlace = (h: Spot | BuildingRef, how = note) => { const r = placeDone(h); if (r) how(r); };

interface Trip { from: Spot; stops: Spot[]; loop?: boolean; listed?: boolean }
/** Remember a route that was found. was: the route it was changed from (another start, one more stop), whose row it takes. The place picked
 *  just before to set out for goes too: the route leads there. */
export function noteTrip(r: Trip, was?: Trip | null) {
  const { stops } = r;
  if (stops.some(isHere)) return;
  const row = (r: Trip): RouteDone => ({ route: { from: isHere(r.from) ? "" : placeText(r.from), to: r.stops.map(placeText), loop: !!r.loop, listed: r.listed } });
  const old = was && recentId(row(was)), all = readRecent().filter((x) => recentId(x) !== old);
  save(all[0] && recentId(all[0]) === hitKey(stops.at(-1)!) ? all.slice(1) : all);
  note(row(r));
}

/** The place again in today's data, by a search for its name; undefined when it is gone. A search lists 50: past those, all that match as
 *  well as the first, for one of 350 benches. */
export function findRecent(r: Place, search: Search): Hit | undefined {
  const same = (h: Hit) => hitKey(h) === r.key || hitKey(h).startsWith(`${r.key}/`); // saved before keys had a spotId
  return search(r.name).find(same) ?? search(r.name, true, true).find(same);
}

/** The places in r, the likeliest next start first: where a route led, then its stops back to where it started. */
export const placesIn = (r: Recent, search: Search): Hit[] =>
  ("key" in r ? [findRecent(r, search)] : "route" in r ? [...r.route.to].reverse().concat(r.route.from || []).map((t) => findPlace(t, search)) : []).filter((h) => !!h);
