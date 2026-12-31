// Bake time: the library's and engineering's bookable items (data/bookable.json) -> the rooms on our plans they are in, for bookable_rooms.json.
import type { BuildingFile } from "../../../schema/floorplan";
import { toWorld, type Xform } from "../geometry.ts";
import type { Question } from "./questions.ts";

export interface LibItem { eid: number; title: string; gid: number; lid: number; capacity?: number; [k: string]: unknown }
export interface LibGroup { lid: number; gid: number; name: string; listed: boolean; location?: string; page?: string; about?: string | null; site?: string; form: { required: string[]; questions?: Question[]; emailDomains: string[]; terms: string | null; redirect?: string | null } | null }
export interface Manual { hide: Record<string, string>; rooms: Record<string, { building: string; label: string; why: string }> }

/** One bookable item; b/f/label set when we know its room, guess when that is our guess, not the library's word. */
export interface Item { eid: number; name: string; gid: number; lid: number; capacity?: number; b?: string; f?: string; label?: string; guess?: string }
/** A room holding bookable items: its outline in world x, z on floor f. */
export interface BookableRoom { b: string; f: string; label: string; ring: [number, number][]; items: number[] }
/** site: its booking system, when not the library's. signIn: that asks for a UCalgary sign-in, so only the visitor can book there. page: the group's own page, if it has one. locked: the number that page gives for a locked room, and the day it was read. */
export interface Group { name: string; lid: number; location?: string; listed: boolean; oneTap: boolean; emailDomains: string[]; terms: string | null; questions?: Question[]; site?: string; signIn?: boolean; page?: string; locked?: { phone: string; read: string } }
export interface Bookable { source: string; groups: Record<number, Group>; items: Item[]; rooms: BookableRoom[] }

const FORM = new Set(["session", "fname", "lname", "email"]);
/** The building of each LibCal location (lid), or those its items name ("EN G 107"); an item at any other location stays unplaced. */
export const BUILDINGS: Record<number, string[]> = { 1035: ["TFDL"], 1394: ["TFDL"], 1398: ["EEEL"], 2167: ["ICT", "ENG"] };

/** Plain name: "150A (Capacity 4)" -> "150A". */
export const itemName = (title: string) => title.replace(/\s*\(Capacity \d+\)\s*$/, "").trim();

const ENTITY: Record<string, string> = { nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…" };
/** The library's terms as plain text, null for none. The scrape keeps the tail of the form tag before them
 *  (id="s-lc-eq-terms" method="post" ...>), HTML entities, and the form's Continue button after them. */
export function cleanTerms(t: string | null): string | null {
  const s = (t ?? "")
    .replace(/^\s*(?:[\w-]+="[^"]*"\s*)+>/, "")
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e: string) =>
      e[0] !== "#" ? (ENTITY[e.toLowerCase()] ?? m) : String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1)))
    .replace(/\s+/g, " ")
    .replace(/\s*Continue$/, "")
    .trim();
  return s || null;
}

export function matchBookable(
  src: { source: string; fetched: string; groups: LibGroup[]; items: LibItem[] },
  manual: Manual,
  buildings: Map<string, { d: BuildingFile; floors: Record<string, Xform> }>,
): Bookable {
  const groups: Record<number, Group> = {};
  for (const g of src.groups) {
    if (manual.hide[g.gid] || !g.form) continue; // no form: never a free slot to read it from
    const phone = g.about?.match(/\blocked\b.*?(\(\d{3}\) \d{3}-\d{4})/)?.[1];
    groups[g.gid] = {
      name: g.name, lid: g.lid, location: g.location, listed: g.listed,
      // a form last read before its questions were (no hour free since) stays on the library's page
      oneTap: !g.form.redirect && (!!g.form.questions || g.form.required.every((f) => FORM.has(f))), emailDomains: g.form.emailDomains, terms: cleanTerms(g.form.terms),
      ...(g.site && { site: g.site }), ...(g.form.redirect && { signIn: true }),
      ...(g.form.questions?.length && { questions: g.form.questions }), ...(g.page && { page: g.page }), ...(phone && { locked: { phone, read: src.fetched } }),
    };
  }
  const rooms = new Map<string, BookableRoom>();
  const items: Item[] = [];
  for (const it of src.items) {
    if (!groups[it.gid]) continue;
    // a room for groups said to hold 1 has a number nobody set, so it says none
    const capacity = it.capacity === 1 && /\bgroup\b/i.test(groups[it.gid].name) ? undefined : it.capacity;
    const item: Item = { eid: it.eid, name: itemName(it.title), gid: it.gid, lid: it.lid, capacity };
    const m = manual.rooms[it.eid];
    // a room number standing alone: "150A", "VR Studio (340F)"; not "Mac30201"
    const labels = m ? [m.label] : [...item.name.matchAll(/(?<![\dA-Za-z])(\d{3}[A-Z]?)(?![\dA-Za-z])/g)].map((x) => x[1]);
    const of = BUILDINGS[it.lid] ?? [], named = of.find((id) => item.name.replace(/ /g, "").startsWith(id));
    const b = buildings.get(m?.building ?? named ?? (of.length === 1 ? of[0] : ""));
    for (const label of labels) {
      const floor = b?.d.floors.find((f) => b.floors[f.id] && f.spaces.some((s) => s.label === label && s.polygon.length > 2));
      if (!b || !floor) continue;
      const space = floor.spaces.find((s) => s.label === label)!, x = b.floors[floor.id];
      Object.assign(item, { b: b.d.id, f: floor.id, label, ...(m && { guess: m.why }) });
      const key = `${floor.id} ${label}`;
      const room = rooms.get(key) ?? { b: b.d.id, f: floor.id, label, items: [], ring: space.polygon.map(([px, py]) => {
        const [wx, wz] = toWorld(x, px, py);
        return [Math.round(wx * 100) / 100, Math.round(wz * 100) / 100] as [number, number];
      }) };
      room.items.push(it.eid);
      rooms.set(key, room);
      break;
    }
    items.push(item);
  }
  return { source: src.source, groups, items, rooms: [...rooms.values()] };
}
