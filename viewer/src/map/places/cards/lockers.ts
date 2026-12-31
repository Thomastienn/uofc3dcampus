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

/** "665 small lockers, 3-tier", "210 lockers for sculpture", "56 lockers, assorted sizes". */
export const holds = (bank: Bank) => bank.rows.map((r) => {
  const [size, more] = r.size?.split(", ") ?? [], sorts = size === "assorted";
  return [[r.count, !sorts && size, r.count === 1 ? "locker" : "lockers", r.for && `for ${r.for}`].filter(Boolean).join(" "), sorts && "assorted sizes", more, r.tiers && `${r.tiers}-tier`].filter(Boolean).join(", ");
});

/** Whether anyone may rent here: the Students' Union's page gives prices and a way to rent, but not for the banks its map keeps for some. */
export const forAll = (bank: Bank) => !bank.reserved && !bank.rows.some((r) => r.for);

const dollars = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
/** What a locker here costs: "$20 Spring/Summer · $40 Fall/Winter". A line for each size where it has both, or where the map does not say which these are. */
export function prices(bank: Bank, terms: LockerTerm[]): string[] {
  const both = ["small", "large"] as const, sizes = both.filter((s) => bank.rows.some((r) => r.size?.startsWith(s)));
  const known = sizes.length > 0 && bank.rows.every((r) => /^(small|large)/.test(r.size ?? "")), shown = known ? sizes : both;
  return shown.map((s) => (shown.length > 1 ? `${s === "small" ? "Small" : "Large"}: ` : "") + terms.map((t) => `${dollars(t[s])} ${t.name}`).join(" · "));
}

/** The next day renting opens, from `today` ("2026-12-30") on: "Spring/Summer renting opens Thu, Apr 1". */
export function opensNext(terms: LockerTerm[], today: string): string {
  const year = +today.slice(0, 4);
  const [day, name] = terms.map((t) => [`${t.opens < today.slice(5) ? year + 1 : year}-${t.opens}`, t.name]).sort()[0];
  return `${name} renting opens ${day === today ? "today" : dayText(day)}`;
}
