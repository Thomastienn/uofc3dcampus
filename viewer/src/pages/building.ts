// A page for each building with floor plans, and the list of them all by code. Pure.
import type { BuildingFacts, Facts } from "../campus/facts/facts.ts";
import { parts, printed, week, type Day, type HoursRow } from "../campus/facts/hours/hours.ts";
import { PLANS } from "../campus/facts/placeSources.ts";
import { capacity, lower, typeLabel, type RoomFacts } from "../campus/facts/roomFacts.ts";
import { latLonToWorld } from "../campus/model.ts";
import { CAMPUSES, MAIN, siteOf, unnamedSite } from "../campus/sites.ts";
import type { Credit } from "../map/places/amenities.ts";
import { BUILDING_NAMES, BUILDING_UNITS, PLACE_LABELS, stated, type Place, type Places } from "../map/places/places.ts";
import { count, esc, fit, fold, glance, link, mapLink, picture, rows, SAYS, SITE, table, TITLE, type Page } from "./page.ts";

/** One building of data/campus.json. at: latitude and longitude, where it is placed. rooms: its room numbers by floor id. */
export interface Building { id: string; name: string; floors: { id: string; level: string }[]; at?: [number, number]; rooms: Record<string, string[]> }
export interface RoomFile { credits: Credit[]; rooms: Record<string, RoomFacts> }

/** Where the names and units added by hand come from (map/places/places.ts BUILDING_NAMES, BUILDING_UNITS). */
const ALSO: Record<string, Credit> = { MSC: { what: "The name Mac Hall", source: "University of Calgary Faculty of Arts, ABCs of UCalgary", url: "https://arts.ucalgary.ca/news/abcs-ucalgary" } };
const SCHULICH: Credit = { what: "Schulich School of Engineering in this building", source: "University of Calgary Facilities, engineering complex", url: "https://www.ucalgary.ca/facilities/buildings-grounds/buildings/canadian-natural-resources-engineering-complex", read: "2026-12-22" };
const CHANGE_ROOMS: Credit = { what: "Members' showers, change rooms and lockers in this building", source: "University of Calgary Active Living, change rooms", url: "https://active-living.ucalgary.ca/facilities/change-rooms", read: "2026-12-23" };
const UNIVERSITY = { "@type": "CollegeOrUniversity", name: "University of Calgary", alternateName: ["U of C", "UofC", "UCalgary"], url: "https://www.ucalgary.ca/" };
export const buildingPath = (id: string) => `/buildings/${id.toLowerCase()}/`;
/** "02" -> "Floor 2", "B1" -> "Floor B1". */
export const floorSay = (level: string) => `Floor ${level.replace(/^0+(?=\d)/, "")}`;
/** A place's floor and room, as a table cell. */
export const whereSay = (p: Place) => (p.floorId ? esc(floorSay(p.floorId.split("/")[1].slice(1)) + (p.room ? `, room ${p.room}` : "")) : "Not stated");
/** The building's own address: the page of two blocks prints both ("KNA 121 University Court NW, KNB 376 ..."). */
const addressOf = (id: string, f?: BuildingFacts) => f?.address && (new RegExp(`\\b${id} ([^,]+)`).exec(f.address)?.[1] ?? f.address);
/** The room numbers people look for: not the plans' vestibules (201V), shafts and the like. */
export const isRoom = (label: string) => /^[A-Z]?\d+[A-T]?$/.test(label);

const and = new Intl.ListFormat("en-CA");
/** The rooms by kind, most first: [["classroom", 12], ["computer lab", 9]]. */
function kindsOf(known: RoomFacts[]): [string, number][] {
  const kinds = new Map<string, number>();
  for (const x of known) {
    const kind = lower(typeLabel(x) ?? "").replace(/ \(.*/, "").replace(/ T/, " t").replace(/^(seminar|conference)$/, "$1 room"); // the two sources word one kind differently
    if (kind) kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
  }
  return [...kinds].sort((x, y) => y[1] - x[1]);
}
/** "12 classrooms, 9 computer labs and more": the first n kinds of these rooms, "" when no kind is known. */
function kindsSay(known: RoomFacts[], n: number): string {
  const top = kindsOf(known).slice(0, n), said = top.map(([k, c]) => count(c, k));
  return !top.length ? "" : top.reduce((a, [, c]) => a + c, 0) < known.length ? `${said.join(", ")} and more` : and.format(said);
}
/** The room with most seats as a tile, those that tie named or counted; none with one room or no seats. */
function mostSeats(known: [string, RoomFacts][]): [string, string][] {
  const seats = Math.max(0, ...known.map(([, x]) => capacity(x) ?? 0)), tie = known.filter(([, x]) => capacity(x) === seats).map(([k]) => k);
  return seats && known.length > 1 ? [[count(seats, "seat"), `Most seats: ${tie.length > 2 ? `${tie.length} rooms` : esc(and.format(tie))}`]] : [];
}

/** A fold for each floor with room numbers. */
function roomsOf(b: Building, facts: RoomFile["rooms"]): string {
  return b.floors.map((f) => {
    const all = [...new Set(b.rooms[f.id] ?? [])].sort((x, y) => x.localeCompare(y, "en", { numeric: true }));
    const known = all.filter((r) => facts[`${b.id} ${r}`]), rest = all.filter((r) => !known.includes(r) && isRoom(r));
    if (!known.length && !rest.length) return "";
    const cells = known.map((r) => {
      const x = facts[`${b.id} ${r}`];
      return [mapLink({ place: `${b.id} ${r}` }, `${b.id} ${r}`), esc(typeLabel(x) ?? ""), esc(capacity(x) ?? "")];
    });
    const listed = known.map((r) => facts[`${b.id} ${r}`]), [top] = kindsOf(listed), total = count(known.length + rest.length, "room");
    return fold(floorSay(f.level), !top ? total : rest.length ? `${count(top[1], top[0])}, ${total} in all` : kindsSay(listed, 2),
      `${known.length ? table(["Room", "Type", "Seats"], cells, "code") : ""}${rest.length ? `<p>${known.length ? "Other rooms" : "Rooms"}: ${esc(rest.join(", "))}.</p>` : ""}`);
  }).join("");
}

const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const clock = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
const daySay = (d: Day) => (d === "secured" ? "card only" : `${clock(d.open)} to ${clock(d.close)}`);
/** A row's week as [["Mon to Fri", "6:00 to 22:00"], ["Sat and Sun", "card only"]]; null when it is not understood or leaves a day out. */
export function weekSay(row: HoursRow): [days: string, hours: string][] | null {
  const w = week(row), out: { from: number; to: number; say: string }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = w?.[(i + 1) % 7]; // Monday first
    if (!d) return null;
    const last = out.at(-1);
    if (last?.say === daySay(d)) last.to = i;
    else out.push({ from: i, to: i, say: daySay(d) });
  }
  return out.map(({ from, to, say }) => [to - from === 6 ? "Every day" : from === to ? SHORT[from] : `${SHORT[from]} ${to - from === 1 ? "and" : "to"} ${SHORT[to]}`, say]);
}
/** The building's regular week, only when the list has one row for it all: not for one door, nor a link to the building. */
function openWeek(hours: HoursRow[]): ReturnType<typeof weekSay> {
  const [row, more] = hours.flatMap(parts);
  return row && !more && !row.door && !/\(link\)/i.test(row.place) ? weekSay(row) : null;
}
/** That week in a sentence. */
function openSay(w: ReturnType<typeof weekSay>): string {
  if (!w) return "";
  return w.every(([, h]) => h === "card only") ? "Card needed at all hours." : `Regular hours: ${w.map((x) => x.join(" ")).join(", ").replace("Every", "every")}.`;
}
function hoursOf(hours: HoursRow[], updated: string | null): string {
  if (!hours.length) return "";
  const each = hours.flatMap(parts), holidays = [...new Set(each.map((h) => h.holiday))], dl = (rs: [string, string][]) => `<dl>${rs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v).replaceAll("\n", "<br>")}</dd>`).join("")}</dl>`;
  const own = (h?: string): [string, string][] => (h ? [["Holidays", h]] : []), one = holidays.length === 1; // the same for every door: said once
  return `<h2 id="hours">Building hours</h2>${each.map((h) => `${each.length > 1 || h.door || /\(/.test(h.place) ? `<h3>${esc(h.door ?? h.place)}</h3>` : ""}${dl([...(weekSay(h)?.map(([d, t]): [string, string] => [d, t.replace("card", "Card")]) ?? [["Regular week", printed(h)] as [string, string]]), ...(one && each.length > 1 ? [] : own(h.holiday))])}`).join("")}${one && each.length > 1 && holidays[0] ? `<h3>All entrances</h3>${dl(own(holidays[0]))}` : ""}
<p class="note">From Campus Security's list${updated ? `, ${esc(updated.replace(/^U/, "u"))}` : ""}. Card only, or Secured, means a card is needed. ${holidays.some(Boolean) ? "Other holidays may differ" : "Holidays differ"}.</p>`;
}

/** Places in the building: rows, or a fold for each kind when there are many. */
function placesOf(ps: Place[]): string {
  const list = (some: Place[]) => rows(some.map((p) => [esc(p.name), esc(p.type ?? PLACE_LABELS[p.kind]), p.floorId ? whereSay(p) : ""]));
  if (ps.length <= 8) return list(ps);
  const kinds = [...new Set(ps.map((p) => p.kind))].map((k) => ps.filter((p) => p.kind === k)).sort((a, b) => b.length - a.length);
  return kinds.map((some) => fold(PLACE_LABELS[some[0].kind], count(some.length, "place"), list(some))).join("");
}

/** The five buildings nearest to b on its campus, with metres from middle to middle in a straight line. */
function nearest(b: Building, all: Building[]): [Building, number][] {
  if (!b.at) return [];
  const [x, z] = latLonToWorld(...b.at);
  return all.filter((o) => o.at && o.id !== b.id && siteOf(o.id) === siteOf(b.id))
    .map((o): [Building, number] => { const [ox, oz] = latLonToWorld(...o.at!); return [o, Math.hypot(ox - x, oz - z)]; })
    .sort((p, q) => p[1] - q[1]).slice(0, 5);
}

/** all: every building, for the ones near this one. */
export function buildingPage(b: Building, facts: Facts, rooms: RoomFile, places: Places, all: Building[] = []): Page {
  const f = facts.buildings[b.id], address = addressOf(b.id, f), site = siteOf(b.id) ?? MAIN;
  const also = BUILDING_NAMES[b.id] ?? [], inside = [...(f?.inside ?? []), ...(BUILDING_UNITS[b.id] ?? [])];
  const here = places.places.filter((p) => p.b === b.id && stated(p)), study = here.filter((p) => p.kind === "study"), rest = here.filter((p) => p.kind !== "study" && p.name !== p.type); // not each bench and recycling bin
  const known = Object.entries(rooms.rooms).filter(([k]) => k.startsWith(`${b.id} `)), kinds = known.map(([, x]) => x), plans = roomsOf(b, rooms.rooms);
  const hours = f?.hours ?? [], week = openWeek(hours), open = openSay(week), eat = here.filter((p) => p.kind === "food" || p.kind === "cafe").length, eats = eat ? `${count(eat, "place")} to eat` : "";
  const about: [string, string][] = [
    ["Building code", b.id],
    ...(also.length ? [["Also called", also.join(", ")] as [string, string]] : []),
    ["Campus", site],
    ...(address ? [["Address", `${address}, Calgary, Alberta`] as [string, string]] : []),
    ...(f?.number ? [["Building number", f.number] as [string, string]] : []),
    ["Floors with plans", b.floors.map((x) => x.level.replace(/^0+(?=\d)/, "")).join(", ")],
    ...(f?.completion ? [[f.completion.label, f.completion.dates.join("; ")] as [string, string]] : []),
    ...(f?.architect?.length ? [["Architect", f.architect.join("; ")] as [string, string]] : []),
  ];
  const near = nearest(b, all), used = new Set(rest.map((p) => p.source));
  const has = and.format(["map", ...(plans ? ["rooms"] : []), ...(hours.length ? ["hours"] : [])]), where = [address, unnamedSite(b.id, b.name)].filter(Boolean).join(", ");
  const is = `${b.name} (${b.id})${also.length ? `, also ${also[0]}` : ""}, ${where || "University of Calgary"}.`, floors = `${count(b.floors.length, "floor plan")}${plans ? " with room numbers" : ""} and directions.`;
  // the four facts asked for most: when it is open, its largest room, food, then what rooms it has
  const facts4 = [
    ...(week ?? []).map(([d, t], i): [string, string] => [t.replace("card", "Card"), t === "card only" || i ? d : `${d}, ${link("#hours", "except holidays")}`]),
    ...mostSeats(known), ...(eat ? [[String(eat), eats.slice(String(eat).length + 1)] as [string, string]] : []),
    ...kindsOf(kinds).map(([k, n]): [string, string] => [String(n), esc(count(n, k).slice(String(n).length + 1))]),
  ].slice(0, 4);
  // for the description, fullest first
  const what = [3, 2, 1].map((n) => kindsSay(kinds, n)).filter(Boolean), says = [...(eats ? what.map((k) => `${k}. ${eats}.`) : []), ...what.map((k) => `${k}.`)];
  return {
    path: buildingPath(b.id), pic: picture(b.id), up: { path: "/buildings/", name: "Buildings" },
    title: fit(TITLE, `${b.name} (${b.id}), UCalgary: ${has}`, `${b.name} (${b.id}), UCalgary: ${has.replace("map, ", "")}`, `${b.name} (${b.id}), UCalgary: map`, `${b.name} (${b.id}), UCalgary`, `${b.id} building, UCalgary: ${has}`),
    description: fit(SAYS, ...[...says, eats && `${eats}.`, ""].flatMap((x) => (open ? [[is, open, x]] : [[is, x, floors], [is, x]])).map((x) => x.filter(Boolean).join(" "))),
    h1: `${b.name} (${b.id})`,
    lead: `<p>${esc([also.length ? `Also called ${also.join(" or ")}.` : "", `${where || "University of Calgary"}.`].filter(Boolean).join(" "))}${!open && hours.length ? ` <a href="#hours">See the hours</a>.` : ""}</p>
${glance(facts4)}
${mapLink({ b: b.id }, "Open on the 3D map", "act")}`,
    body: `${hoursOf(hours, facts.hoursUpdated)}
${plans ? `<h2>Rooms</h2>${plans}<p class="note">Room numbers are read off the floor plans. Types and seats are the university's, where it lists them.</p>` : ""}
${inside.length ? `<h2>What is inside</h2><ul>${inside.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
${rest.length ? `<h2>Food, services and places</h2>${placesOf(rest)}` : ""}
${study.length ? `<p>${link(`/study/#${b.id}`, `${count(study.length, "study spot")} in this building`)}, with seats where listed.</p>` : ""}
${near.length ? `<h2>Buildings nearby</h2>${rows(near.map(([o, m]) => [link(buildingPath(o.id), `${o.name} (${o.id})`), "", `${Math.round(m / 10) * 10} m`]))}<p class="note">In a straight line, middle to middle; the walk is longer.</p>` : ""}
${fold("About the building", f?.completion || f?.architect?.length ? "Address, history" : "Address, floors", `<dl>${about.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`)}`,
    css: "summary span{flex:none}",
    line: [address, site === MAIN ? "" : site, also.length ? `also called ${also.join(", ")}` : "", count(b.floors.length, "floor")].filter(Boolean).join("; "),
    read: facts.fetched,
    about: {
      "@type": "Place", name: b.name, alternateName: [b.id, ...also], hasMap: `${SITE}/?b=${b.id}`,
      ...(address && { address: { "@type": "PostalAddress", streetAddress: address, addressLocality: "Calgary", addressRegion: "AB", addressCountry: "CA" } }),
      ...(b.at && { geo: { "@type": "GeoCoordinates", latitude: +b.at[0].toFixed(5), longitude: +b.at[1].toFixed(5) } }),
      containedInPlace: UNIVERSITY,
    },
    sources: [
      PLANS,
      ...(f ? facts.credits.map((c) => ({ ...c, read: /hours/i.test(c.what) ? facts.hoursFetched : facts.fetched })) : []),
      ...(BUILDING_UNITS[b.id] ? [b.id === "KNA" ? CHANGE_ROOMS : SCHULICH] : []), ...(ALSO[b.id] ? [ALSO[b.id]] : []), ...(known.length ? rooms.credits : []), ...places.credits.filter((c) => used.has(c.what)),
    ],
  };
}

export function buildingsPage(all: Building[], facts: Facts): Page {
  const sorted = [...all].sort((x, y) => x.id.localeCompare(y.id));
  const list = (bs: Building[]) => table(["Code", "Building"], bs.map((b) => {
    const address = addressOf(b.id, facts.buildings[b.id]);
    return [link(buildingPath(b.id), b.id), `${link(buildingPath(b.id), [b.name, ...(BUILDING_NAMES[b.id] ?? [])].join(", "))}${address ? `<small>${esc(address)}</small>` : ""}`];
  }), "code");
  const known = ["ICT", "MS", "TFDL", "MSC"].flatMap((id) => all.filter((b) => b.id === id)).map((b) => `${b.id}: ${b.name}.`);
  const [main, ...others] = CAMPUSES.map((site) => ({ site, bs: sorted.filter((b) => (siteOf(b.id) ?? MAIN) === site) })).filter((x) => x.bs.length);
  return {
    path: "/buildings/", title: "UCalgary building codes: what ICT, MS and TFDL stand for",
    description: fit(SAYS, ...[4, 3, 2].map((n) => `${known.slice(0, n).join(" ")} ${all.length - n} more codes.`)),
    h1: "University of Calgary building codes",
    lead: "<p><b>ICT 102</b> means room 102 in the building ICT.</p>",
    body: `<h2>${esc(main.site)}</h2>${list(main.bs)}
<h2>Other campuses</h2>${others.map(({ site, bs }) => fold(site, count(bs.length, "building"), list(bs))).join("")}
<p class="note">The ${all.length} buildings with floor plans on the map.</p>`,
    css: "td small{display:block;color:var(--soft)}",
    line: "every building code with its name and address", read: facts.fetched,
    sources: facts.credits.filter((c) => !/hours/i.test(c.what)).map((c) => ({ ...c, read: facts.fetched })),
  };
}
