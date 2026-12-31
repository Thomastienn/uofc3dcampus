// The library's bookable rooms and items in the viewer (data/bookable_rooms.json, made by match.ts at bake time): loaded
// once, found by name in search, and their rings inset for the shown floor's blocks (tints.ts). No three.js or React, so it tests under node.
import { readConditions } from "../map/places/query/conditions.ts";
import { termScore, words } from "../map/places/query/match.ts";
import { FILLER } from "../map/places/query/rank.ts";
import type { Bookable, BookableRoom, Item } from "./match.ts";

export type { Bookable, BookableRoom, Item };

/** The item's page on its booking site (the library's, or its group's own); with a slot's start, that time is picked when it opens. */
export const itemUrl = (eid: number, site = "https://workrooms.ucalgary.ca", start?: string) => `${site}/space/${eid}${start ? `?date=${encodeURIComponent(start)}` : ""}`;

let loading: Promise<Bookable | null> | undefined;
/** data/bookable_rooms.json; null when it does not load (nothing is bookable then), and tried again on the next open. */
export const loadBookable = () =>
  (loading ??= fetch("/bookable_rooms.json").then((r) => r.json() as Promise<Bookable>).then(sized).catch(() => ((loading = undefined), null)));
/** A room for groups said to hold 1 has a number nobody set, so it says none; the file keeps it. */
export const sized = (d: Bookable): Bookable =>
  ({ ...d, items: d.items.map((i) => (i.capacity === 1 && /\bgroup\b/i.test(d.groups[i.gid]?.name) ? { ...i, capacity: undefined } : i)) });

/** The bookable room on floor f labelled label, if any. */
export const roomAt = (d: Bookable, f: string, label: string) => d.rooms.find((r) => r.f === f && r.label === label);
/** The items in a room, in the room's order. */
export const itemsIn = (d: Bookable, r: BookableRoom) => r.items.map((eid) => d.items.find((i) => i.eid === eid)!).filter(Boolean);

/** Words that list every item: the Book a room chip searches the first. */
export const LIST = ["bookable", "workroom", "reserve"].map((w) => [w]);

/** Words for a room of any kind, beside how many it is for. */
const ROOM = new Set(["book", "group", "meeting", "room", "rooms", "space", "study"]);

/** The items q names: every query word starts a word of the item's name or its group's ("211C", "Mac30201", "VR Studio",
 *  "virtual reality"), or names them all ("bookable", "workroom"). A word may be its building instead ("EEEL workroom"),
 *  but not every word: "TFDL" alone names no item. Best match first: "211C" before "211B (Screen Casting…)".
 *  "study room for 8" lists the workrooms and meeting rooms for so many, the smallest first; not one for a use of its own, as the VR Studio. */
export function findItems(d: Bookable, q: string): Item[] {
  const c = readConditions(q), { seats } = c;
  if (seats) return c.near || !words(c.q).every((t) => ROOM.has(t) || FILLER.has(t)) ? []
    : d.items.filter((i) => (i.capacity ?? 0) >= seats && /rooms$/i.test(d.groups[i.gid]?.name)).sort((a, b) => a.capacity! - b.capacity!);
  const terms = words(q);
  if (!terms.length) return [];
  const hits: [Item, number][] = [];
  for (const i of d.items) {
    const ws = [words(i.name), words(d.groups[i.gid]?.name ?? ""), ...LIST];
    const own = terms.map((t) => Math.max(...ws.map((w) => termScore(t, w))));
    const s = own.map((x, k) => x || termScore(terms[k], words(i.b ?? "")));
    if (own.some((x) => x > 0) && s.every((x) => x > 0)) hits.push([i, s.reduce((a, b) => a + b)]);
  }
  return hits.sort((a, b) => b[1] - a[1]).map((h) => h[0]); // stable: equal matches keep the library's order
}

/** What the Book a room card lists for q, all with nothing typed: search's items, but words may also be the building's code or name (nameOf), alone too, and
 *  "study room" is no name of any, so it leaves none out. */
export function listItems(d: Bookable, q: string, nameOf: (b: string) => string): Item[] {
  const c = readConditions(q), terms = words(c.q), fits = d.items.filter((i) => !c.seats || (i.capacity ?? 0) >= c.seats);
  const by = (ts: string[]) => fits.filter((i) => {
    const ws = words(`${i.name} ${d.groups[i.gid]?.name ?? ""} ${i.b ?? ""} ${i.b ? nameOf(i.b) : ""} ${i.label ?? ""}`);
    return ts.every((t) => ws.some((w) => w.startsWith(t)));
  });
  const named = by(terms);
  return named.length ? named : by(terms.filter((t) => !ROOM.has(t) && !FILLER.has(t)));
}

export const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
/** Items under what they share, their kind and building (Workrooms in TFDL), in the library's order; those alone of their kind together, last.
 *  each: for how many, once for all of them, else the most any is for. */
export function itemGroups(d: Bookable, items: Item[]) {
  const of = (i: Item) => `${d.groups[i.gid]?.name}/${i.b ?? ""}`, alone = (i: Item) => d.items.filter((x) => of(x) === of(i)).length === 1;
  const groups = new Map<string, Item[]>();
  for (const i of items) { const id = alone(i) ? "" : of(i); groups.set(id, [...(groups.get(id) ?? []), i]); }
  return [...groups].sort(([a], [b]) => +!a - +!b).map(([id, its]) => {
    const seats = its.map((i) => i.capacity ?? 0), most = Math.max(...seats), same = seats.every((n) => n === most);
    const many = `${its.length} ${id && its[0].b ? `in ${its[0].b}` : its.length === 1 ? "space" : "spaces"}`, each = same ? people(most) + (its.length > 1 ? " each" : "") : `up to ${people(most)}`;
    return { id, title: id ? d.groups[its[0].gid].name : "Other spaces", items: its, same, line: most ? `${many} · ${each}` : many };
  });
}

/** ring moved d inwards: each corner along the bisector of its two edges' inward normals (the ring is not closed by a repeat of its first point). */
export function inset(ring: [number, number][], d: number): [number, number][] {
  const n = ring.length, area = ring.reduce((a, [x, z], i) => a + x * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * z, 0);
  const s = area > 0 ? 1 : -1; // inward is left of each edge when the shoelace area is positive
  const normal = ([ax, az]: [number, number], [bx, bz]: [number, number]) => {
    const l = Math.hypot(bx - ax, bz - az) || 1;
    return [(-(bz - az) / l) * s, ((bx - ax) / l) * s];
  };
  return ring.map((p, i) => {
    const [ax, az] = normal(ring[(i + n - 1) % n], p), [bx, bz] = normal(p, ring[(i + 1) % n]);
    const k = d / Math.max(0.3, 1 + ax * bx + az * bz); // miter length, capped at sharp corners
    return [p[0] + (ax + bx) * k, p[1] + (az + bz) * k];
  });
}
