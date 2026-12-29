// What a link into the map shows when it is shared in a chat: the name of the room, building, place or route it opens, a line
// about it and its picture: where it is (/card/, drawn by bake/cards.ts), or a view of the building (share/<CODE>.jpg, scripts/share-pics.ts).
// bake/pages.ts writes the names and lines to dist/share.json; the Worker puts one link's into the page it serves (booking/worker.ts). Pure.
import { readCard } from "../camera/cardLink.ts";
import { siteOf } from "../campus/sites.ts";
import { capacity, typeLabel, type RoomFacts } from "../campus/facts/roomFacts.ts";
import { lotName, type Lot } from "../map/places/parking/parking.ts";
import { PLACE_LABELS, type Place } from "../map/places/places.ts";
import { isShared, placeKey } from "../notes/text.ts";
import { floorSay, type Building } from "./building.ts";
import { slug } from "./packs.ts";
import { esc, picture, SITE } from "./page.ts";
import { panelCard, type Says } from "./panelCards.ts";

interface Model { code: string; name?: string }
/** full: the model's whole name, which a link has. What has a picture: every building with floor plans, and the residences and artworks with a name of their own. */
export function pictured(buildings: { id: string; names: string[] }[], models: Model[]): { code: string; name: string; sub: string; full?: string }[] {
  const named = models.filter((m) => m.name && (/^ART_/.test(m.code) || / Hall$|House$/.test(m.name)) && !/^(BR|STR)_/.test(m.code) && !buildings.some((b) => b.id === m.code));
  return [
    ...buildings.map((b) => ({ code: b.id, name: b.names[0] ?? b.id, sub: `${b.id}, ${siteOf(b.id) ?? "University of Calgary"}` })),
    ...named.map((m) => ({ code: m.code, name: m.name!.replace(/ \(.*\)$/, ""), full: m.name, sub: m.code.startsWith("ART_") ? "Public art, University of Calgary" : "Residence, University of Calgary" })),
  ];
}

export const onFloor = (level: string) => floorSay(level).replace("Floor", "floor");
/** What a link opens: say is one sentence, pic the code of its building's picture, card the picture that shows where it is: a pack (packs.ts) and the name in it.
 *  tap: what a tap does, where that is not to open it on the map. */
export interface Thing { name: string; say: string; pic?: string; card?: string; tap?: string }
/** on: the floors a place of this name is on once ("spots": outside), each with a picture of it. */
interface Known extends Thing { on?: string[] }
/** dist/share.json. things: rooms with known facts, places, car parks, residences and art by their name in a link, lower case.
 *  floors: each one's level, id and rooms. walks: minutes on foot between two buildings, residences or car parks, the first in the alphabet first.
 *  notes: every place that takes notes besides the buildings, as they are kept (notes/find.ts keyOf). */
export interface ShareIndex { buildings: Record<string, { name: string; floors: [level: string, id: string, rooms: string[]][]; say: string }>; things: Record<string, Known>; walks: Walks; notes: string[] }
export type Walks = Record<string, Record<string, number>>;

/** Who can park, the public first, two kinds at most: a chat cuts a longer line. */
const lotSay = (l: Lot) => [...l.kinds].sort((a, b) => +(a.public === "no") - +(b.public === "no")).slice(0, 2)
  .map((k) => `${k.label}${k.rate ? `: ${k.rate}` : ""}`.replace(/\.$/, "")).join(". ") || (l.attrs?.DETAILS ?? "Who can park is not stated");

export function shareIndex(all: Building[], facts: Record<string, RoomFacts>, places: Place[], lots: Lot[], pics: ReturnType<typeof pictured>, walks: Walks): ShareIndex {
  const names = Object.fromEntries(all.map((b) => [b.id, b.name])), things: ShareIndex["things"] = {};
  const inside = (b: string | null, floorId?: string | null) => (b ? ` in ${names[b] ?? b}${floorId ? `, ${onFloor(floorId.split("/")[1].slice(1))}` : ""}` : " on campus");
  for (const p of pics) if (p.full) things[p.full.toLowerCase()] = { name: p.name, say: `${p.sub}.`, pic: p.code };
  for (const l of lots) things[lotName(l).toLowerCase()] = { name: lotName(l), say: `Parking. ${lotSay(l)}.`, on: ["spots"] };
  /** Floors whose plan has rooms: the others have no picture. */
  const planned = new Set(all.flatMap((b) => Object.keys(b.rooms).filter((f) => b.rooms[f].length)));
  const spots = new Map<string, number>(), spot = (p: Place) => `${p.floorId ?? "spots"}/${slug(p.name)}`;
  for (const p of places) spots.set(spot(p), (spots.get(spot(p)) ?? 0) + 1);
  for (const p of places) {
    const key = p.name.toLowerCase(), kind = p.type && p.type !== p.name ? p.type : PLACE_LABELS[p.kind];
    // a link with a name several places have opens the one nearest the view: say only what holds for all
    const on = [...(things[key]?.on ?? []), ...(spots.get(spot(p)) === 1 && (!p.floorId || planned.has(p.floorId)) ? [p.floorId ?? "spots"] : [])];
    things[key] = things[key] ? { name: p.name, say: `${kind} on campus.`, on } : { name: p.name, say: `${kind}${inside(p.b, p.floorId)}.`, pic: p.b ?? undefined, on };
  }
  for (const b of all) for (const [floorId, rooms] of Object.entries(b.rooms)) for (const r of rooms) {
    const f = facts[`${b.id} ${r}`], seats = f && capacity(f);
    if (f) things[`${b.id} ${r}`.toLowerCase()] = { name: `Room ${b.id} ${r}`, say: `${typeLabel(f) ?? "Room"}${seats ? ` with ${seats} seats` : ""}${inside(b.id, floorId)}.`, pic: b.id, card: `${floorId}/${slug(r)}` };
  }
  return {
    buildings: Object.fromEntries(all.map((b) => [b.id, { name: b.name, floors: b.floors.map((f): [string, string, string[]] => [f.level, f.id, b.rooms[f.id] ?? []]), say: `See its ${b.floors.length === 1 ? "floor plan" : `${b.floors.length} floors`} and find a room.` }])),
    things, walks,
    notes: [...new Set([
      ...Object.keys(facts).filter((r) => isShared(facts[r].type)),
      ...[...places.filter((p) => p.kind !== "sport").map((p) => placeKey(p.name, p.floorId)), ...pics.map((p) => p.full && placeKey(p.full))].filter((k) => !!k) as string[],
    ])],
  };
}

/** What a link's text names; null for text that names nothing known, so no one can put words of their own on our card. */
function find(text: string, { buildings, things }: ShareIndex): Thing | null {
  const spot = / @-?\d+,-?\d+(?:,(.+))?$/.exec(text.trim()); // its spot and floor (camera/placeText.ts)
  text = text.trim().slice(0, spot?.index);
  const key = text.toLowerCase(), known = Object.hasOwn(things, key) && things[key];
  if (known) {
    const { on, ...t } = known, floor = spot ? spot[1] ?? "spots" : on?.length === 1 ? on[0] : undefined;
    return floor && on?.includes(floor) ? { ...t, pic: floor === "spots" ? t.pic : floor.split("/")[0], card: `${floor}/${slug(t.name)}` } : t;
  }
  const id = Object.keys(buildings).find((b) => b.toLowerCase() === key || buildings[b].name.toLowerCase() === key);
  if (id) return { name: `${buildings[id].name} (${id})`, say: buildings[id].say, pic: id };
  const [code, room] = text.toUpperCase().split(" ");
  const floor = Object.hasOwn(buildings, code) && buildings[code].floors.find((f) => f[2].includes(room));
  return floor ? { name: `Room ${code} ${room}`, say: `In ${buildings[code].name}, ${onFloor(floor[0])}.`, pic: code, card: `${floor[1]}/${slug(room)}` } : null;
}

/** Every picture a card can name (Thing.card): bake/pages.ts checks they are there. */
export const cardsOf = ({ buildings, things, walks }: ShareIndex) => [
  ...Object.values(buildings).flatMap((b) => b.floors.flatMap(([, id, rooms]) => (rooms.length ? ["plan", ...rooms.map(slug)] : []).map((r) => `${id}/${r}`))),
  ...Object.values(things).flatMap((t) => (t.on ?? []).map((f) => `${f}/${slug(t.name)}`)),
  ...Object.entries(walks).flatMap(([a, w]) => Object.keys(w).map((b) => `walk/${a}/${b}`)),
];

const short = (t: Thing) => t.name.replace(/^Room /, "");
/** The card of a link (camera/link.ts reads the same parameters); null for one that opens nothing we can name.
 *  says: the file of names and lines the link's card needs (panelCards.ts saysFile). */
export function shareCard(search: string, index: ShareIndex, says: Says = {}): Thing | null {
  const q = new URLSearchParams(search), from = q.get("from"), stops = q.getAll("to"), link = readCard(search), panel = link && panelCard(link, says);
  if (panel) return panel;
  if (q.has("meet")) return { name: "Let’s meet in the middle", say: "Share your location on the campus map, and see where to meet." }; // route/meet/: who is in it is not for a preview
  if (from && stops.length) {
    const start = find(from, index), end = find(stops.at(-1)!, index);
    if (!start || !end) return null;
    const [a, b] = [start, end].map((t) => t.pic ?? slug(t.name)).sort(), min = stops.length === 1 && !q.has("loop") && Object.hasOwn(index.walks, a) ? index.walks[a][b] : undefined;
    return { name: q.has("loop") ? `Round trip from ${short(start)}` : `Walk from ${short(start)} to ${short(end)}`, say: `${min ? `About ${min} min on foot` : "Walking directions"}, step by step, indoors where possible.`, pic: end.pic, card: min ? `walk/${a}/${b}` : q.has("loop") ? undefined : end.card };
  }
  const reach = q.get("reach"), centre = reach && find(reach, index);
  if (centre) return { ...centre, name: `How far you can walk from ${short(centre)}`, say: "Everywhere you can get to within some minutes on foot." };
  const place = q.get("place"), id = q.get("b")?.toUpperCase();
  if (place) return find(place, index);
  if (!id && q.get("find")?.trim()) return { name: "Places on the campus map", say: "What a search found, marked with pins.", tap: "Tap to see them on the 3D campus map." };
  if (!id || !Object.hasOwn(index.buildings, id)) return null;
  const b = index.buildings[id], asked = q.get("floor")?.toUpperCase().replace(/^.*\/F?/, "").padStart(2, "0"), floor = b.floors.find((f) => f[0] === asked);
  return { name: `${b.name} (${id})${floor ? `, ${onFloor(floor[0])}` : ""}`, say: b.say, pic: id, card: floor?.[2].length ? `${floor[1]}/plan` : undefined };
}

/** index.html with the card of one link in place of the site's own. */
export function dress(html: string, search: string, t: Thing): string {
  const set = { title: t.name, description: `${t.say} ${t.tap ?? "Tap to open it on the 3D campus map."}`, url: `${SITE}/${search}`, image: t.card ? `${SITE}/card/${t.card}.png` : t.pic ? picture(t.pic) : `${SITE}/og.jpg` };
  return Object.entries(set).reduce((h, [k, v]) => h.replace(new RegExp(`(<meta property="og:${k}" content=")[^"]*`), (_, head) => head + esc(v)), html);
}
