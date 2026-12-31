// The Students' Union's rental lockers (data/lockers.json, scripts/fetch_lockers.py) in a card's words: what a bank holds, what one costs and
// when renting opens next. Each bank is a place of data/places.json too, kind "locker". Pure but for the fetch.
import { dayText } from "../../../dates/list.ts";
import type { Credit } from "../amenities.ts";

/** opens: the day of the year renting starts, "08-01"; large, small: dollars for the whole term. */
export interface LockerTerm { name: string; semesters: number; opens: string; large: number; small: number }
/** A pin of the SU's map. size, tiers, for: only what the map says; why: what kept it off our plans. */
export interface Bank { id: string; name: string; b: string | null; floorId: string | null; rows: { count: number; size?: string; tiers?: number; for?: string }[]; reserved?: string; why?: string }
/** offer: the page's words, only while it prints one. */
export interface Rent { who: string; each: number; about: number; offer?: string; terms: LockerTerm[]; how: string; notes: string[]; cleanOut: string }
export interface Lockers { formatVersion: 1; read: string; credits: Credit[]; rent: Rent; banks: Bank[] }

let loading: Promise<Lockers> | undefined;
/** data/lockers.json, fetched once; rejects without it. */
export const loadLockers = () => (loading ??= fetch("/lockers.json").then((r) => r.json() as Promise<Lockers>).catch((e) => { loading = undefined; throw e; }));

/** A size the bank has: "665 small lockers", "210 lockers for sculpture", "56 lockers, assorted sizes"; doors: how many stand over each other. */
export const holds = (bank: Bank) => bank.rows.map((r) => {
  const [size, more] = r.size?.split(", ") ?? [], sorts = size === "assorted";
  return { say: [[r.count, !sorts && size, r.count === 1 ? "locker" : "lockers", r.for && `for ${r.for}`].filter(Boolean).join(" "), sorts && "assorted sizes", more].filter(Boolean).join(", "),
    doors: r.tiers ?? (more === "full height" ? 1 : undefined), size: (["large", "small"] as const).find((s) => size?.startsWith(s)) };
});

/** Whether anyone may rent here: the Students' Union's page gives prices and a way to rent, but not for the banks its map keeps for some. */
export const forAll = (bank: Bank) => !bank.reserved && !bank.rows.some((r) => r.for);

/** The page's offer without its shouting: "LOCKERS 1/2 PRICE FOR WINTER 2027!" is "Lockers 1/2 price for winter 2027". */
export const offerSay = (offer: string) => (offer === offer.toUpperCase() ? offer[0] + offer.slice(1).toLowerCase() : offer).replace(/!+$/, "");

const dollars = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
/** What a locker of that size costs: "$20 Spring/Summer · $40 Fall/Winter". */
export const price = (size: "large" | "small", terms: LockerTerm[]) => terms.map((t) => `${dollars(t[size])} ${t.name}`).join(" · ");

/** From the cheapest to the dearest of these sizes: "$20 to $40". */
export const priceRange = (sizes: ("large" | "small")[], terms: LockerTerm[]) => {
  const all = sizes.flatMap((s) => terms.map((t) => t[s]));
  return [...new Set([Math.min(...all), Math.max(...all)])].map(dollars).join(" to ");
};

/** The next term to rent for, from `today` ("2026-12-30") on, and the day renting opens: "Spring/Summer", "Thu, Apr 1". */
export function opensNext(terms: LockerTerm[], today: string): [term: string, day: string] {
  const year = +today.slice(0, 4);
  const [day, name] = terms.map((t) => [`${t.opens < today.slice(5) ? year + 1 : year}-${t.opens}`, t.name]).sort()[0];
  return [name, day === today ? "today" : dayText(day)];
}
