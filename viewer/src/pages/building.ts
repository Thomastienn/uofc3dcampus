// A page for each building with floor plans, and the list of them all by code. Pure.
import type { BuildingFacts, Facts } from "../campus/facts/facts.ts";
import { printed } from "../campus/facts/hours/hours.ts";
import { PLANS } from "../campus/facts/placeSources.ts";
import { capacity, typeLabel, type RoomFacts } from "../campus/facts/roomFacts.ts";
import { CAMPUSES, MAIN, siteOf } from "../campus/sites.ts";
import type { Credit } from "../map/places/amenities.ts";
import { BUILDING_NAMES, BUILDING_UNITS, PLACE_LABELS, type Place, type Places } from "../map/places/places.ts";
import { esc, link, mapLink, picture, SITE, table, type Page } from "./page.ts";

/** One building of data/campus.json. at: latitude and longitude, where it is placed. rooms: its room numbers by floor id. */
export interface Building { id: string; name: string; floors: { id: string; level: string }[]; at?: [number, number]; rooms: Record<string, string[]> }
export interface RoomFile { credits: Credit[]; rooms: Record<string, RoomFacts> }

/** Where the names and units added by hand come from (map/places/places.ts BUILDING_NAMES, BUILDING_UNITS). */
const ALSO: Record<string, Credit> = { MSC: { what: "The name Mac Hall", source: "University of Calgary Faculty of Arts, ABCs of UCalgary", url: "https://arts.ucalgary.ca/news/abcs-ucalgary" } };
const SCHULICH: Credit = { what: "Schulich School of Engineering in this building", source: "University of Calgary Facilities, engineering complex", url: "https://www.ucalgary.ca/facilities/buildings-grounds/buildings/canadian-natural-resources-engineering-complex", read: "2026-12-22" };
const CHANGE_ROOMS: Credit = { what: "Members' showers, change rooms and lockers in this building", source: "University of Calgary Active Living, change rooms", url: "https://active-living.ucalgary.ca/facilities/change-rooms", read: "2026-12-23" };
const UNIVERSITY = { "@type": "CollegeOrUniversity", name: "University of Calgary", alternateName: ["U of C", "UofC", "UCalgary"], url: "https://www.ucalgary.ca/" };
export const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
export const buildingPath = (id: string) => `/buildings/${id.toLowerCase()}/`;
/** "02" -> "Floor 2", "B1" -> "Floor B1". */
export const floorSay = (level: string) => `Floor ${level.replace(/^0+(?=\d)/, "")}`;
/** A place's floor and room, as a table cell. */
export const whereSay = (p: Place) => (p.floorId ? esc(floorSay(p.floorId.split("/")[1].slice(1)) + (p.room ? `, room ${p.room}` : "")) : "Not stated");
/** The building's own address: the page of two blocks prints both ("KNA 121 University Court NW, KNB 376 ..."). */
const addressOf = (id: string, f?: BuildingFacts) => f?.address && (new RegExp(`\\b${id} ([^,]+)`).exec(f.address)?.[1] ?? f.address);
/** The room numbers people look for: not the plans' vestibules (201V), shafts and the like. */
export const isRoom = (label: string) => /^[A-Z]?\d+[A-T]?$/.test(label);

function roomsOf(b: Building, facts: RoomFile["rooms"]): string {
  return b.floors.map((f) => {
    const all = [...new Set(b.rooms[f.id] ?? [])].sort((x, y) => x.localeCompare(y, "en", { numeric: true }));
    const known = all.filter((r) => facts[`${b.id} ${r}`]), rest = all.filter((r) => !known.includes(r) && isRoom(r));
    if (!known.length && !rest.length) return "";
    const rows = known.map((r) => {
      const x = facts[`${b.id} ${r}`];
      return [mapLink({ place: `${b.id} ${r}` }, `${b.id} ${r}`), esc(typeLabel(x) ?? "Not stated"), esc(capacity(x) ?? "Not stated")];
    });
    return `<h3>${esc(floorSay(f.level))}</h3>${known.length ? table(["Room", "Type", "Seats"], rows, "code") : ""}${rest.length ? `<p>${known.length ? "Other rooms" : "Rooms"}: ${esc(rest.join(", "))}.</p>` : ""}`;
  }).join("");
}

export function buildingPage(b: Building, facts: Facts, rooms: RoomFile, places: Places): Page {
  const f = facts.buildings[b.id], address = addressOf(b.id, f), site = siteOf(b.id) ?? MAIN;
  const also = BUILDING_NAMES[b.id] ?? [], inside = [...(f?.inside ?? []), ...(BUILDING_UNITS[b.id] ?? [])];
  const here = places.places.filter((p) => p.b === b.id), study = here.filter((p) => p.kind === "study"), rest = here.filter((p) => p.kind !== "study" && p.name !== p.type); // not each bench and recycling bin
  const listed = Object.keys(rooms.rooms).filter((k) => k.startsWith(`${b.id} `)).length, plans = roomsOf(b, rooms.rooms);
  const rows: [string, string][] = [
    ["Building code", esc(b.id)],
    ...(also.length ? [["Also called", esc(also.join(", "))] as [string, string]] : []),
    ["Campus", esc(site)],
    ["Address", address ? `${esc(address)}, Calgary, Alberta` : "Not stated"],
    ...(f?.number ? [["Building number", esc(f.number)] as [string, string]] : []),
    ["Floors with plans", esc(b.floors.map((x) => x.level.replace(/^0+(?=\d)/, "")).join(", "))],
    ...(f?.completion ? [[f.completion.label, esc(f.completion.dates.join("; "))] as [string, string]] : []),
    ...(f?.architect?.length ? [["Architect", esc(f.architect.join("; "))] as [string, string]] : []),
  ];
  const holidays = f?.hours?.some((h) => h.holiday);
  const hours = f?.hours?.length
    ? `<h2>Building hours</h2>${table(["Entrance", "Regular week", ...(holidays ? ["Holidays"] : [])], f.hours.map((h) => [esc(h.door ?? h.place), esc(printed(h)), ...(holidays ? [esc(h.holiday ?? "Not stated").replaceAll("\n", "<br>")] : [])]))}<p class="note">As Campus Security prints them${facts.hoursUpdated ? `, ${esc(facts.hoursUpdated.replace(/^U/, "u"))}` : ""}. Secured means a card is needed. ${holidays ? "Other holidays may differ" : "Holidays differ"}.</p>` : "";
  const placed = (p: Place) => [esc(p.name), esc(p.type ?? PLACE_LABELS[p.kind]), whereSay(p)];
  const used = new Set(rest.map((p) => p.source));
  return {
    path: buildingPath(b.id), pic: picture(b.id), up: { path: "/buildings/", name: "Buildings" },
    title: `${b.name} (${b.id}), University of Calgary: map, rooms${hours ? ", hours" : ""}`,
    description: `${b.id} is ${b.name}${also.length ? ` (${also[0]})` : ""} at the University of Calgary${address ? `, ${address}` : site === MAIN ? "" : `, ${site}`}. ${count(b.floors.length, "floor plan")}${listed ? `, details of ${count(listed, "room")}` : ""}${hours ? ", building hours" : ""} and directions.`,
    h1: `${b.name} (${b.id})`,
    body: `${mapLink({ b: b.id }, "Open on the 3D map", "act")}
<dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl>
${hours}
${inside.length ? `<h2>What is inside</h2><ul>${inside.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
${rest.length ? `<h2>Food, services and places</h2>${table(["Name", "Kind", "Where"], rest.map(placed))}` : ""}
${study.length ? `<p>${esc(count(study.length, "study spot"))} in this building: ${link(`/study/#${b.id}`, "list with seats")}.</p>` : ""}
${plans ? `<h2>Rooms</h2><p class="note">Room numbers are read off the floor plans. Types and seats are shown where the university lists them.</p>${plans}` : ""}`,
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
      ...(BUILDING_UNITS[b.id] ? [b.id === "KNA" ? CHANGE_ROOMS : SCHULICH] : []), ...(ALSO[b.id] ? [ALSO[b.id]] : []), ...(listed ? rooms.credits : []), ...places.credits.filter((c) => used.has(c.what)),
    ],
  };
}

export function buildingsPage(all: Building[], facts: Facts): Page {
  const main = all.filter((b) => !siteOf(b.id)).length;
  const sorted = [...all].sort((x, y) => x.id.localeCompare(y.id));
  return {
    path: "/buildings/", title: "University of Calgary building codes: all buildings by name and address",
    description: `What UCalgary building codes such as MS, ICT, ENG and TFDL stand for. ${all.length} buildings, ${main} of them on main campus, with addresses, rooms and maps.`,
    h1: "University of Calgary building codes",
    body: `<p>A room such as ICT 102 is a building code and a room number. These are the ${all.length} buildings with floor plans on the map. Each links to its rooms, hours and address.</p>
${CAMPUSES.map((site) => `<h2>${esc(site)}</h2>${table(["Code", "Building", "Address"], sorted.filter((b) => (siteOf(b.id) ?? MAIN) === site)
    .map((b) => [link(buildingPath(b.id), b.id), link(buildingPath(b.id), [b.name, ...(BUILDING_NAMES[b.id] ?? [])].join(", ")), esc(addressOf(b.id, facts.buildings[b.id]) ?? "Not stated")]), "code")}`).join("\n")}`,
    line: "every building code with its name and address", read: facts.fetched,
    sources: facts.credits.filter((c) => !/hours/i.test(c.what)).map((c) => ({ ...c, read: facts.fetched })),
  };
}
