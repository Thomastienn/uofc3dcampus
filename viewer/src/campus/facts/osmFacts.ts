// What OpenStreetMap says of a place, washroom, car park or building (data/osm_facts.json, scripts/osm_facts.py), in plain
// words for its card and for search. It fills in what no better source gives: hours from the library, the dining operator
// or Campus Security always win (shownHours). Pure (no DOM, no store).
import type { Spot } from "../../ui/store.ts";
import type { FactSource } from "./sources.ts";

/** One OSM feature. osm: its id ("n123"); tags: all of them as given; edited: the day of its last edit, of any tag.
 *  by "name": matched to ours by name and distance. */
export interface OsmFact { osm: string; tags: Record<string, string>; edited: string; by?: "name" }
/** A building's own feature if it has one, the elevators in it, and the washrooms in it that no room could be given. */
export type OsmBuilding = Partial<OsmFact> & { elevators?: OsmFact[]; washrooms?: OsmFact[] };
/** places: by data/places.json id; washrooms: by "MSC 487W"; lots: the height signs on the way in, by lot name. */
export interface OsmFacts {
  formatVersion: 1; fetched: string;
  places: Record<string, OsmFact | undefined>; washrooms: Record<string, OsmFact | undefined>;
  lots: Record<string, OsmFact[] | undefined>; buildings: Record<string, OsmBuilding | undefined>;
}
type Tags = OsmFact["tags"];

export const factOf = (o: OsmFacts | null, s: Spot) =>
  "kind" in s ? (s.placeId ? o?.places[s.placeId] : undefined) : o?.washrooms[`${s.b} ${s.room}`];

const WHEELCHAIR: Record<string, string> = {
  yes: "Wheelchair accessible", designated: "Wheelchair accessible", limited: "Partly wheelchair accessible", no: "Not wheelchair accessible",
};
export const wheelchair = (t: Tags) => WHEELCHAIR[t.wheelchair];
const capital = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
const plain = (v = "") => v.split(";").map((x) => x.trim().replaceAll("_", " ")).filter(Boolean);
/** The x of every "prefix:x" tag that says v. */
const under = (t: Tags, prefix: string, v = "yes") => Object.keys(t).filter((k) => k.startsWith(`${prefix}:`) && t[k] === v).map((k) => k.slice(prefix.length + 1).replaceAll("_", " "));

/** What a place serves and how: "Sushi · Vegan, halal options · Takeout". That a café is a coffee shop is not said again. */
export const offer = (t: Tags) => [
  capital(plain(t.cuisine).filter((c) => c !== "coffee shop" || t.amenity !== "cafe").join(", ")), under(t, "diet").length && `${capital(under(t, "diet").join(", "))} options`,
  t.takeaway === "yes" && "Takeout", t.delivery === "yes" && "Delivery",
].filter(Boolean).join(" · ");

const yesNo = (key: string, yes = "Yes", no = "No") => (t: Tags) => (t[key] === "yes" ? yes : t[key] === "no" ? no : undefined);
const ACCESS: Record<string, string> = { customers: "Customers only", private: "Private", permit: "Permit only" };
/** The rest worth reading, by label; a tag not here stays in the file and out of the card. */
const DETAILS: [string, (t: Tags) => string | undefined][] = [
  ["Who may use it", (t) => ACCESS[t.access]],
  ["Cost", yesNo("fee", "Fee charged", "Free")],
  ["Indoor seating", yesNo("indoor_seating")], ["Outdoor seating", yesNo("outdoor_seating")],
  ["Pay with", (t) => capital(under(t, "payment").join(", "))], ["Not accepted", (t) => capital(under(t, "payment", "no").join(", "))],
  ["Cash deposits", yesNo("cash_in")], ["ATM", yesNo("atm")],
  ["Wi-Fi", (t) => ({ wlan: "Yes", yes: "Yes", no: "No" })[t.internet_access]],
  ["Prescriptions", yesNo("dispensing")], ["Second-hand goods", yesNo("second_hand")],
  ["Bike tools", (t) => capital(under(t, "service:bicycle").join(", "))],
  ["Parcel pickup", yesNo("parcel_pickup")], ["Parcel drop-off", yesNo("parcel_mail_in")],
  ["Mail collected", (t) => t.collection_times], ["Recycles", (t) => capital(under(t, "recycling").join(", "))],
  ["Sport", (t) => capital(plain(t.sport).join(", "))], ["Surface", (t) => capital(plain(t.surface).join(", "))],
  ["Lit at night", yesNo("lit")], ["Covered", yesNo("covered")], ["Heated", yesNo("heating")], ["Capacity", (t) => t.capacity],
  ["Menstrual products", yesNo("toilets:menstrual_products")], ["Place to wash hands", yesNo("toilets:handwashing")],
  ["Operator", (t) => t.operator], ["About", (t) => t.description],
  ["Checked by a mapper", (t) => (/^\d{4}-\d\d-\d\d$/.test(t.check_date ?? "") ? day(t.check_date) : undefined)],
];
export const details = (t: Tags) => DETAILS.flatMap(([label, say]): [string, string][] => { const v = say(t); return v ? [[label, v]] : []; });
export const changingTable = (t: Tags) => yesNo("changing_table", "Changing table", "No changing table")(t);

/** Ways to reach a place, each [label, href]; a website only when it is a web address. */
export function contacts(t: Tags): [string, string][] {
  const web = (label: string, v?: string, site?: string): [string, string][] =>
    !v ? [] : /^https?:\/\//.test(v) ? [[label, v]] : site ? [[label, `${site}${encodeURIComponent(v)}`]] : [];
  return [
    ...(t.phone ? [[t.phone, `tel:${t.phone.replace(/[^+\d]/g, "")}`] as [string, string]] : []),
    ...web("Website", t.website), ...(t.email ? [[t.email, `mailto:${t.email}`] as [string, string]] : []),
    ...web("Instagram", t["contact:instagram"], "https://www.instagram.com/"), ...web("Facebook", t["contact:facebook"], "https://www.facebook.com/"),
  ];
}

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
/** An opening_hours value as each week day's hours, Sunday first ("11:00–17:00", "Closed", "Not listed"), and those on holidays;
 *  null when it says more than days and times, and is then shown as written. */
export function osmWeek(s: string): { week: string[]; holidays?: string } | null {
  if (s === "24/7") return { week: Array(7).fill("Open 24 hours") };
  const week: string[] = Array(7).fill("Not listed");
  let holidays: string | undefined;
  for (const rule of s.split(/;\s*|,\s+/).filter(Boolean)) {
    const m = /^([A-Z][a-zH](?:[-,][A-Z][a-zH])*) (off|closed|\d\d:\d\d-\d\d:\d\d(?:,\d\d:\d\d-\d\d:\d\d)*)$/.exec(rule);
    if (!m) return null;
    const say = /^\d/.test(m[2]) ? m[2].replaceAll("-", "–").replaceAll(",", ", ") : "Closed";
    for (const part of m[1].split(",")) {
      if (part === "PH") { holidays = say; continue; }
      const [a, b] = part.split("-").map((d) => DAYS.indexOf(d));
      if (a < 0 || (b !== undefined && b < 0)) return null;
      for (let d = a; ; d = (d + 1) % 7) {
        week[d] = say;
        if (d === (b ?? a)) break;
      }
    }
  }
  return { week, holidays };
}

/** The hours to show from OSM: none when the library or the dining operator (own) gives the place's, or when the feature is a
 *  whole building whose hours Campus Security lists. */
export const shownHours = (f: OsmFact | undefined, better: { own: boolean; building: boolean }) =>
  f && !better.own && !(f.tags.building && better.building) ? f.tags.opening_hours : undefined;

/** Every name a feature goes by. */
export const osmNames = (t: Tags = {}) => [t.name, t.alt_name, t.old_name, t.official_name].filter((x): x is string => !!x);
/** What people call a feature of a kind our own places do not have, by its `amenity`. */
const CALLED: Tags = { pub: "pub bar beer", fast_food: "fast food", pharmacy: "drugstore" };
/** What else search finds a feature by: what it is, serves or sells, and access. */
export const searchWords = (t: Tags) => [
  CALLED[t.amenity], ...plain(t.cuisine), ...under(t, "diet"), ...plain(t.sport),
  ...(WHEELCHAIR[t.wheelchair] === WHEELCHAIR.yes ? ["wheelchair", "accessible"] : []), t.changing_table === "yes" && "changing table baby change", t.shop === "convenience" && "convenience",
  t["toilets:menstrual_products"] === "yes" && "menstrual products tampons pads",
  t.takeaway === "yes" && "takeout takeaway", t.outdoor_seating === "yes" && "patio", t.delivery === "yes" && "delivery",
].filter((x): x is string => !!x);

/** A height sign in metres: "2.25", "2 m" or 6'6"; null when not understood. */
export function metres(sign = ""): number | null {
  const ft = /^(\d+)'(?:(\d+)")?$/.exec(sign), m = /^(\d+(?:\.\d+)?)(?: ?m)?$/.exec(sign);
  return ft ? +ft[1] * 0.3048 + +(ft[2] ?? 0) * 0.0254 : m ? +m[1] : null;
}
/** The lowest sign on the way into a car park, "1.98 m (6′6″)", each rounded down. */
export function heightLimit(signs: OsmFact[] = []): string | null {
  const all = signs.map((s) => metres(s.tags.maxheight)).filter((x): x is number => x !== null);
  if (!all.length) return null;
  const low = Math.min(...all), inches = Math.floor(low / 0.0254 + 1e-6);
  return `${(Math.floor(low * 100 + 1e-6) / 100).toFixed(2)} m (${Math.floor(inches / 12)}′${inches % 12}″)`;
}

/** What helps someone get around building id: its own access, its elevators, and its washrooms with a word on access.
 *  short: what the lines are about, in a few words each. */
export function buildingAccess(o: OsmFacts | null, id: string): { lines: string[]; short: string[]; from: OsmFact[] } {
  const b = o?.buildings[id], up = b?.elevators ?? [], lines: string[] = [], short: string[] = [], from: OsmFact[] = [];
  if (b?.tags && wheelchair(b.tags)) lines.push(wheelchair(b.tags)), short.push(wheelchair(b.tags)), from.push(b as OsmFact);
  if (up.length) {
    const ok = up.filter((e) => wheelchair(e.tags) === WHEELCHAIR.yes).length;
    short.push(`${up.length} ${up.length === 1 ? "elevator" : "elevators"}`);
    lines.push(`${up.length} ${up.length === 1 ? "elevator" : "elevators"} mapped${ok ? `, ${ok} marked wheelchair accessible` : ""}`), from.push(...up);
  }
  const rooms = Object.entries(o?.washrooms ?? {}).filter(([k]) => k.startsWith(`${id} `)).map(([k, f]): [string, OsmFact] => [k.slice(id.length + 1), f!]);
  const said = new Map<string, number>();
  for (const [room, f] of [...rooms, ...(b?.washrooms ?? []).map((f): [string, OsmFact] => ["", f])]) {
    const say = [wheelchair(f.tags), changingTable(f.tags)].filter(Boolean).join(", ").toLowerCase(), floor = f.tags["level:ref"];
    if (!say) continue;
    const line = `${room ? `Washroom ${room}` : floor ? `Washroom on floor ${floor}, room not known` : "Washroom, floor not known"}: ${say}`;
    said.set(line, (said.get(line) ?? 0) + 1), from.push(f);
  }
  const washrooms = [...said.values()].reduce((n, x) => n + x, 0);
  if (washrooms) short.push(`${washrooms} ${washrooms === 1 ? "washroom" : "washrooms"}`);
  return { short, lines: [...lines, ...[...said].map(([l, n]) => (n > 1 ? l.replace("Washroom", `${n} washrooms`) : l))], from };
}
/** Facts about the building itself that no better source has. */
export const buildingAbout = (t: Tags = {}): [string, string][] =>
  ([["Former name", t.old_name], ["Also called", t.alt_name], ["Air conditioning", yesNo("air_conditioning")(t)]] as const).flatMap(([k, v]) => (v ? [[k, v]] : []));

/** "2026-09-18" as "Sep 18, 2026". */
export const day = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" });
/** Where features are from and when each was last edited, as a Sources row. */
export function osmRow(fs: OsmFact[], what: string, kind: FactSource["kind"] = "fact", note?: string): FactSource {
  const days = fs.map((f) => f.edited).sort(), [first, last] = [days[0], days[days.length - 1]], [, t, n] = /^(.)(\d+)$/.exec(fs[0].osm)!;
  return {
    what, kind, note, source: "© OpenStreetMap contributors (ODbL)", date: first === last ? `last edited ${day(last)}` : `last edits ${day(first)} to ${day(last)}`,
    url: fs.length === 1 ? `https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[t]}/${n}` : "https://www.openstreetmap.org/copyright",
  };
}
/** The row for a place's or washroom's card; nothing when the card shows nothing of the feature. replaced: a better source's hours are shown in place of its own. */
export function spotRow(f: OsmFact, name: string, isRoom: boolean, replaced: boolean): FactSource | null {
  const t = f.tags, shows = !!(wheelchair(t) || changingTable(t) || offer(t) || contacts(t).length || details(t).length || t.opening_hours);
  if (!shows) return null;
  const other = f.by && t.name && t.name !== name && `It calls this place “${t.name}”.`;
  return osmRow([f], isRoom ? "Washroom access and features" : replaced ? "Access, contact and details" : "Hours, access, contact and details", isRoom ? "guess" : "fact", [
    isRoom && "This map has no room numbers, so this is the one washroom on our plans that fits its point.",
    f.by && "Matched to this place by name and position.", other, replaced && t.opening_hours && "Its own hours are left out: the hours here are from a better source.",
  ].filter(Boolean).join(" ") || undefined);
}
