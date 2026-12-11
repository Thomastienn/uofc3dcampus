// Bake time: the library's bookable items (data/bookable.json) -> the rooms on our plans they are in, for bookable_rooms.json.
import type { BuildingFile } from "../../../schema/floorplan";
import { toWorld, type Xform } from "../geometry.ts";

export interface LibItem { eid: number; title: string; gid: number; lid: number; capacity?: number; [k: string]: unknown }
export interface LibGroup { lid: number; gid: number; name: string; listed: boolean; location?: string; form: { required: string[]; emailDomains: string[]; terms: string | null } | null }
export interface Manual { hide: Record<string, string>; rooms: Record<string, { building: string; label: string; why: string }> }

/** One bookable item; b/f/label set when we know its room, guess when that is our guess, not the library's word. */
export interface Item { eid: number; name: string; gid: number; lid: number; capacity?: number; b?: string; f?: string; label?: string; guess?: string }
/** A room holding bookable items: its outline in world x, z on floor f. */
export interface BookableRoom { b: string; f: string; label: string; ring: [number, number][]; items: number[] }
export interface Group { name: string; lid: number; location?: string; listed: boolean; oneTap: boolean; emailDomains: string[]; terms: string | null }
export interface Bookable { source: string; groups: Record<number, Group>; items: Item[]; rooms: BookableRoom[] }

const FORM = new Set(["session", "fname", "lname", "email"]);
// shortcut: every location the library lists today is in TFDL; give each location a building when another library joins
export const BUILDING = "TFDL";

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
  src: { source: string; groups: LibGroup[]; items: LibItem[] },
  manual: Manual,
  buildings: Map<string, { d: BuildingFile; floors: Record<string, Xform> }>,
): Bookable {
  const groups: Record<number, Group> = {};
  for (const g of src.groups) {
    if (manual.hide[g.gid] || !g.form) continue; // no form: no free slot this week to read it from
    groups[g.gid] = {
      name: g.name, lid: g.lid, location: g.location, listed: g.listed,
      // extra questions (date of birth, project...) stay on the library's page
      oneTap: g.form.required.every((f) => FORM.has(f)), emailDomains: g.form.emailDomains, terms: cleanTerms(g.form.terms),
    };
  }
  const rooms = new Map<string, BookableRoom>();
  const items: Item[] = [];
  for (const it of src.items) {
    if (!groups[it.gid]) continue;
    const item: Item = { eid: it.eid, name: itemName(it.title), gid: it.gid, lid: it.lid, capacity: it.capacity };
    const m = manual.rooms[it.eid];
    // a room number standing alone: "150A", "VR Studio (340F)"; not "Mac30201"
    const labels = m ? [m.label] : [...item.name.matchAll(/(?<![\dA-Za-z])(\d{3}[A-Z]?)(?![\dA-Za-z])/g)].map((x) => x[1]);
    const b = buildings.get(m?.building ?? BUILDING);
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
