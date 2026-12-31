// The one short line under a place's name in a list: what it is, where it is, until when it is open. What is left out is on its card. Pure (no DOM, no store).
import type { openParts } from "../../../campus/facts/hours/dining.ts";
import { openLook } from "../../../campus/facts/openNow.ts";
import { siteOf, unnamedSite } from "../../../campus/sites.ts";
import type { Spot } from "../../../ui/store.ts";
import { POINT_LABELS } from "../amenities.ts";
import { PLACE_LABELS } from "../places.ts";
import { cutAway } from "./cutAway.ts";

/** Note, building, campus (if not the main one) and floor for a room; kind, stop number and routes for a map place. */
export const spotSub = (r: Spot) => ("kind" in r ? r.sub : [r.note, r.bName, unnamedSite(r.b, r.bName), `Floor ${r.level}`].filter(Boolean).join(" · "));
/** A washroom is a room whose note says so. */
export const isWashroom = (r: Spot) => !("kind" in r) && /washroom/i.test(r.note ?? "");

/** Letters of a line that fit between a row's icon and its distance on a 390 px phone. */
const LINE = 42;
const upper = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
/** The first two parts there are, or the first alone where both do not fit: a line is never cut within our own words. */
const say = (...parts: (string | undefined)[]) => {
  const [a = "", b] = parts.filter((p) => !!p), both = `${a} · ${b}`;
  return upper(b && both.length <= LINE ? both : a);
};

/** What a row's icon says already. */
const BY_ICON = new Set<string>([...Object.values(PLACE_LABELS), ...Object.values(POINT_LABELS), "Campus service", "Drinking water", "Elevator", "Parking", "Walking and running loop"]);
/** The kind a row leaves to its icon, for who cannot see one. */
export const iconSays = (r: Spot) => { const kind = "kind" in r && cutAway(r.sub).sub.split(" · ")[0]; return kind && BY_ICON.has(kind) ? kind : undefined; };
/** what: what kind of thing, or who may use it, where that is said; where: its building and floor; room, seats: a study spot's, as many there share a
 *  name; icon: a kind its icon says too. */
function bits(r: Spot): { what?: string; where?: string; room?: string; seats?: string; icon?: string } {
  if (!("kind" in r)) {
    const note = cutAway(r.note ?? "").sub.split(" · ").slice(0, 2).join(", ");
    return { what: note || r.bName, where: unnamedSite(r.b, r.bName) ?? `Floor ${r.level}` };
  }
  const [kind, ...rest] = cutAway(r.sub).sub.split(" · "), icon = iconSays(r), type = icon ? undefined : kind;
  // the name of these has the building already: how many there are, or where in it, as the source puts it ("Main floor, beside elevator")
  if (r.kind === "locker") return { what: rest[0], icon };
  if (r.kind === "emergency" && r.spotId) return { what: rest.find((p) => !/^[A-Z]{2,5}( floor \S+)?( room \S+)?$|^(the pin|exact|floor and exact) /.test(p)) ?? rest[0], icon };
  if (!r.placeId && r.kind !== "water") {
    const [what, where] = type ? [type, rest[0]] : rest;
    return /inaccessible/i.test(where ?? "") ? { what: where, where: what, icon } : { what, where, icon };
  }
  const [floor, room] = rest.find((p) => /^\S+ floor \S/.test(p))?.split(/(?=, room )/) ?? [], lost = rest.some((p) => /floor.* not known$/.test(p));
  const b = floor?.split(" ")[0] ?? r.within ?? rest.find((p) => /^[A-Z]{2,5}$/.test(p)), site = siteOf(b ?? null), access = rest.find((p) => p === "Private" || p === "Permit only");
  // with no building known, the place's own words
  const where = b && site ? `${b}, ${site}` : floor ?? (b ? (lost ? `${b}, floor not known` : b) : rest.find((p) => p !== access && !/not known$/.test(p)));
  const what = access && type && !where ? `${type}, ${access.toLowerCase()}` : access ?? (r.kind === "study" ? undefined : type);
  return { what, where, room: r.kind === "study" ? room : undefined, seats: rest.find((p) => /^\d+ seats?$/.test(p)), icon };
}

type Hours = Parameters<typeof openParts>[0];
/** Until when it is open, in a few grey words ("until 20:00", "building until 20:00" where only its building's hours are known), or in
 *  colour what is not normal: "closes in 40 min", "closed, opens Mon 07:00". Nothing when not known. */
export function hoursSay(open: Hours, at: Date): { say: string; tone?: "yellow" | "red" } | null {
  const l = openLook(open, at);
  if (!l) return null;
  if (l.tone === "success") return { say: `${open.building ? "building " : ""}${l.when || "open"}` };
  const said = l.say.replace(/^./, (c) => c.toLowerCase());
  return l.tone === "warning" ? { say: said, tone: "yellow" } : { say: said + l.when.replace("· ", ", "), tone: "red" };
}

/** A row's line, its hours apart for their colour: `sub`, then `hours`. inside: under its building's name, so that is not said again; listed: in a list of its
 *  kind, so that is not either; first: goes before all. Where both do not fit, what is not normal stays, else what it says of the place. */
export function rowLine(r: Spot, { open, at, inside, listed, first }: { open?: Hours; at?: Date; inside?: boolean; listed?: boolean; first?: string } = {}): { sub: string; hours?: NonNullable<ReturnType<typeof hoursSay>> } {
  const h = open && at && hoursSay(open, at), { what, where, room = "", seats, icon } = bits(r);
  const own = inside ? where?.replace(/^[A-Z]{2,5}(,? |$)/, "") : where, full = own && own + room, lead = first ?? ((!isWashroom(r) && own) || what || ""); // of a washroom: whose it is
  if (h) {
    for (const l of lead === own ? [full, own, own?.replace(", floor not known", "")] : [lead]) if (l && `${l} · ${h.say}`.length <= LINE) return { sub: upper(l), hours: h };
    if (h.tone || !lead) return { sub: "", hours: { ...h, say: upper(h.say) } };
  }
  const club = "kind" in r && r.kind === "club"; // its room alone: its card says the rest
  return { sub: first ? say(first, club ? undefined : own) : (inside ? say(full, seats ?? what) : say(what, full, seats)) || (listed ? "" : icon ?? "") };
}
