// What a link into the map shows when it is shared in a chat: the name of the room, building, place or route it opens, a line
// about it and its picture (share/<CODE>.jpg, scripts/share-pics.ts). bake/pages.ts writes the names and lines to dist/share.json;
// the Worker puts one link's into the page it serves (booking/worker.ts). Pure.
import { siteOf } from "../campus/sites.ts";
import { capacity, typeLabel, type RoomFacts } from "../campus/facts/roomFacts.ts";
import { lotName, type Lot } from "../map/places/parking/parking.ts";
import { PLACE_LABELS, type Place } from "../map/places/places.ts";
import { floorSay, type Building } from "./building.ts";
import { esc, picture, SITE } from "./page.ts";

interface Model { code: string; name?: string }
/** full: the model's whole name, which a link has. What has a picture: every building with floor plans, and the residences and artworks with a name of their own. */
export function pictured(buildings: { id: string; names: string[] }[], models: Model[]): { code: string; name: string; sub: string; full?: string }[] {
  const named = models.filter((m) => m.name && (/^ART_/.test(m.code) || / Hall$|House$/.test(m.name)) && !/^(BR|STR)_/.test(m.code) && !buildings.some((b) => b.id === m.code));
  return [
    ...buildings.map((b) => ({ code: b.id, name: b.names[0] ?? b.id, sub: `${b.id}, ${siteOf(b.id) ?? "University of Calgary"}` })),
    ...named.map((m) => ({ code: m.code, name: m.name!.replace(/ \(.*\)$/, ""), full: m.name, sub: m.code.startsWith("ART_") ? "Public art, University of Calgary" : "Residence, University of Calgary" })),
  ];
}

const onFloor = (level: string) => floorSay(level).replace("Floor", "floor");
/** What a link opens: say is one sentence, pic the code of its picture. */
interface Thing { name: string; say: string; pic?: string }
/** dist/share.json. things: rooms with known facts, places, car parks, residences and art by their name in a link, lower case. */
export interface ShareIndex { buildings: Record<string, { name: string; levels: string[]; rooms: string[]; say: string }>; things: Record<string, Thing> }

/** Who can park, the public first, two kinds at most: a chat cuts a longer line. */
const lotSay = (l: Lot) => [...l.kinds].sort((a, b) => +(a.public === "no") - +(b.public === "no")).slice(0, 2)
  .map((k) => `${k.label}${k.rate ? `: ${k.rate}` : ""}`.replace(/\.$/, "")).join(". ") || (l.attrs?.DETAILS ?? "Who can park is not stated");

export function shareIndex(all: Building[], facts: Record<string, RoomFacts>, places: Place[], lots: Lot[], pics: ReturnType<typeof pictured>): ShareIndex {
  const names = Object.fromEntries(all.map((b) => [b.id, b.name])), things: ShareIndex["things"] = {};
  const inside = (b: string | null, floorId?: string | null) => (b ? ` in ${names[b] ?? b}${floorId ? `, ${onFloor(floorId.split("/")[1].slice(1))}` : ""}` : " on campus");
  for (const p of pics) if (p.full) things[p.full.toLowerCase()] = { name: p.name, say: `${p.sub}.`, pic: p.code };
  for (const l of lots) things[lotName(l).toLowerCase()] = { name: lotName(l), say: `Parking. ${lotSay(l)}.` };
  for (const p of places) {
    const key = p.name.toLowerCase(), kind = p.type && p.type !== p.name ? p.type : PLACE_LABELS[p.kind];
    // a link with a name several places have opens the one nearest the view: say only what holds for all
    things[key] = things[key] ? { name: p.name, say: `${kind} on campus.` } : { name: p.name, say: `${kind}${inside(p.b, p.floorId)}.`, pic: p.b ?? undefined };
  }
  for (const b of all) for (const [floorId, rooms] of Object.entries(b.rooms)) for (const r of rooms) {
    const f = facts[`${b.id} ${r}`], seats = f && capacity(f);
    if (f) things[`${b.id} ${r}`.toLowerCase()] = { name: `Room ${b.id} ${r}`, say: `${typeLabel(f) ?? "Room"}${seats ? ` with ${seats} seats` : ""}${inside(b.id, floorId)}.`, pic: b.id };
  }
  return {
    buildings: Object.fromEntries(all.map((b) => [b.id, { name: b.name, levels: b.floors.map((f) => f.level), rooms: Object.values(b.rooms).flat(), say: `See its ${b.floors.length === 1 ? "floor plan" : `${b.floors.length} floors`} and find a room.` }])),
    things,
  };
}

/** What a link's text names; null for text that names nothing known, so no one can put words of their own on our card. */
function find(text: string, { buildings, things }: ShareIndex): Thing | null {
  text = text.trim().replace(/ @-?\d+,-?\d+(,.+)?$/, ""); // its spot and floor (camera/placeText.ts)
  const key = text.toLowerCase(), known = Object.hasOwn(things, key) && things[key];
  if (known) return known;
  const id = Object.keys(buildings).find((b) => b.toLowerCase() === key || buildings[b].name.toLowerCase() === key);
  if (id) return { name: `${buildings[id].name} (${id})`, say: buildings[id].say, pic: id };
  const [code, room] = text.toUpperCase().split(" ");
  return Object.hasOwn(buildings, code) && buildings[code].rooms.includes(room) ? { name: `Room ${code} ${room}`, say: `In ${buildings[code].name}.`, pic: code } : null;
}

/** The card of a link (camera/link.ts reads the same parameters); null for one that opens nothing we can name. */
export function shareCard(search: string, index: ShareIndex): Thing | null {
  const q = new URLSearchParams(search), from = q.get("from"), stops = q.getAll("to");
  if (q.has("meet")) { // route/meet/share.ts: a friend asked where they are, or the place found for those who said
    const at = find((q.get("pick") ?? "").replace(/ @-?\d+,.*$/, ""), index);
    return at ? { name: `Meet at ${at.name}`, say: "In the middle of everyone so far. See your way there, or add yourself.", pic: at.pic }
      : { name: "Where are you?", say: "Say where you are, and see where to meet in the middle." };
  }
  if (from && stops.length) {
    const start = find(from, index), end = find(stops.at(-1)!, index);
    const short = (t: Thing) => t.name.replace(/^Room /, "");
    return start && end && { name: q.has("loop") ? `Round trip from ${short(start)}` : `Walk from ${short(start)} to ${short(end)}`, say: "Walking directions step by step, indoors where possible.", pic: end.pic };
  }
  const place = q.get("place"), id = q.get("b")?.toUpperCase();
  if (place) return find(place, index);
  if (!id || !Object.hasOwn(index.buildings, id)) return null;
  const b = index.buildings[id], asked = q.get("floor")?.toUpperCase().replace(/^.*\/F?/, "").padStart(2, "0"), level = b.levels.find((l) => l === asked);
  return { name: `${b.name} (${id})${level ? `, ${onFloor(level)}` : ""}`, say: b.say, pic: id };
}

/** index.html with the card of one link in place of the site's own. */
export function dress(html: string, search: string, t: Thing): string {
  const set = { title: t.name, description: `${t.say} Tap to open it on the 3D campus map.`, url: `${SITE}/${search}`, image: t.pic ? picture(t.pic) : `${SITE}/og.jpg` };
  return Object.entries(set).reduce((h, [k, v]) => h.replace(new RegExp(`(<meta property="og:${k}" content=")[^"]*`), (_, head) => head + esc(v)), html);
}
