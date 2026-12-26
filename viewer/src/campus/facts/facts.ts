// Building facts the panel and search show (data/building_info.json, scripts/build_building_info.py): address,
// what is inside, construction facts and the Facilities page, and Campus Security's hours rows. All as printed.
import type { Credit } from "../../map/places/amenities.ts";
import { addCredits, ui, type UIState } from "../../ui/store.ts";
import type { NoticesFile } from "../../notices/list.ts";
import { closureDays, type AcademicDates } from "./hours/academic.ts";
import { datesOf } from "./hours/dated.ts";
import { parts, type HoursRow } from "./hours/hours.ts";
import type { Dining } from "./hours/dining.ts";
import type { OsmFacts } from "./osmFacts.ts";
import type { RoomFacts } from "./roomFacts.ts";

/** One building's facts, each only where its source gives it. guessed: its page was matched by name alone. */
export interface BuildingFacts {
  address?: string; number?: string; inside?: string[]; url?: string; guessed?: true;
  completion?: { label: string; dates: string[] }; architect?: string[]; contractor?: string[];
  hours?: HoursRow[];
}
/** fetched: the day the Facilities pages were read; hoursUpdated: the hours list's own date line, "Updated April 2026"; hoursFetched: the day that list was read.
 *  made: counts the times the app put the hours together (below), for what is drawn by them. */
export interface Facts { made?: number; formatVersion: 1; fetched: string; credits: Credit[]; hoursUpdated: string | null; hoursFetched: string; buildings: Record<string, BuildingFacts | undefined> }

/** The file as the app shows it: the live list's hours when that was read later, a row for each part of a building the list gives its own, and each row with its dated days (hours/dated.ts). */
export function withHours(file: Facts, live: NoticesFile["hours"] | undefined, academic: AcademicDates | null): Facts {
  const newer = live && live.fetched > file.hoursFetched ? live : undefined, updated = newer ? newer.updated : file.hoursUpdated, closures = closureDays(academic);
  const rows = (b: string) => (newer ? newer.buildings[b] : file.buildings[b]?.hours)?.flatMap(parts).map((r) => ({ ...r, ...datesOf(r, updated, closures) }));
  const ids = new Set([...Object.keys(file.buildings), ...Object.keys(newer?.buildings ?? {})]);
  return { ...file, hoursUpdated: updated, hoursFetched: newer?.fetched ?? file.hoursFetched, buildings: Object.fromEntries([...ids].map((b) => [b, { ...file.buildings[b], hours: rows(b) }])) };
}
const HOURS = "Building hours";
let file: Facts | null = null, made = 0;
/** The three come in any order: the facts are put together again with each. */
function take(patch: Partial<Pick<UIState, "academic" | "notices">>) {
  const { academic, notices, credits } = { ...ui.get(), ...patch }, facts = file && { ...withHours(file, notices?.hours, academic), made: ++made };
  ui.set({ ...patch, ...(facts && { facts, credits: credits.map((c) => (c.what.startsWith(HOURS) && facts.hoursUpdated ? { ...c, what: `${HOURS} (${facts.hoursUpdated})` } : c)) }) });
}
/** Optional: without it a building's panel has its name and floors only, and search finds no building by a unit inside. */
export const loadFacts = (setInside: (by: Record<string, string[] | undefined>) => void, addCredits: (c: Credit[]) => void) =>
  fetch("/building_info.json").then((r) => r.json()).then((facts: Facts) => {
    setInside(Object.fromEntries(Object.entries(facts.buildings).map(([b, f]) => [b, f?.inside])));
    addCredits(facts.credits);
    file = facts;
    take({});
  }).catch((e) => console.warn("no building_info.json", e));

/** data/osm_facts.json into the store; without it the cards have what the other sources say. */
export const loadOsm = (then: (o: OsmFacts) => void) =>
  fetch("/osm_facts.json").then((r) => r.json()).then((osm: OsmFacts) => (ui.set({ osm }), then(osm))).catch((e) => console.warn("no osm_facts.json", e));

/** Optional, and kept out of git (the operator's terms forbid republishing): without it food outlets go by their building's hours. */
export const loadDining = (addCredits: (c: Credit[]) => void) =>
  fetch("/dining.json").then((r) => r.json()).then((dining: Dining) => {
    ui.set({ dining });
    addCredits([{ what: `Food outlet hours (fetched ${dining.fetched})`, source: "University of Calgary Dining", url: dining.source }]);
  }).catch((e) => console.warn("no dining.json", e));

let dates: Promise<AcademicDates | null> | undefined;
const answered = (r: Response) => (r.ok ? r.json() : Promise.reject(new Error(`${r.url} ${r.status}`)));
/** The copy the Worker keeps fresh (dates/feed.ts), or the one built in when offline. Fetched once; null without either, and
 *  tried again on the next ask: until then every date is of an unknown kind (hours/academic.ts). */
export const loadAcademic = () =>
  (dates ??= fetch("/api/dates", { signal: AbortSignal.timeout(3e3) }).then(answered).catch(() => fetch("/academic_dates.json").then(answered)).then((academic: AcademicDates) => (take({ academic }), addCredits(academic.credits), academic))
    .catch((e) => (console.warn("no academic_dates.json", e), (dates = undefined), null)));

let notices: Promise<NoticesFile | null> | undefined;
/** The university's notices and newest hours (notices/feed.ts). Fetched once; null without them, and tried again on the next ask. */
export const loadNotices = () =>
  (notices ??= fetch("/api/notices", { signal: AbortSignal.timeout(10e3), priority: "low" }).then(answered).then((notices: NoticesFile) => (take({ notices }), notices))
    .catch((e) => (console.warn("no notices", e), (notices = undefined), null)));

/** data/room_facts.json (bake.ts): each room's facts by "<building> <ROOM>". */
export interface RoomFile { credits: Credit[]; rooms: Record<string, RoomFacts> }
let rooms: Promise<RoomFile | null> | undefined;
/** The file once it is here, for a panel to show a room's facts at once. */
export let roomFile: RoomFile | null = null;
/** Fetched once; null without it, and tried again on the next ask. Here and not in RoomFacts.tsx: the map modes (campus/modes/zones.ts) read it too, and
 *  must not pull the overlay's React and Astryx into the map's chunk. */
export const loadRoomFacts = () =>
  (rooms ??= fetch("/room_facts.json").then((r) => r.json() as Promise<RoomFile>)
    .then((f) => (addCredits(f.credits), (roomFile = f))).catch(() => ((rooms = undefined), null)));
