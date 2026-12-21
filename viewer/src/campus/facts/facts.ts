// Building facts the panel and search show (data/building_info.json, scripts/build_building_info.py): address,
// what is inside, construction facts and the Facilities page, and Campus Security's hours rows. All as printed.
import type { Credit } from "../../map/places/amenities.ts";
import { addCredits, ui } from "../../ui/store.ts";
import type { AcademicDates } from "./hours/academic.ts";
import type { HoursRow } from "./hours/hours.ts";
import type { Dining } from "./hours/dining.ts";
import type { OsmFacts } from "./osmFacts.ts";
import type { RoomFacts } from "./roomFacts.ts";

/** One building's facts, each only where its source gives it. guessed: its page was matched by name alone. */
export interface BuildingFacts {
  address?: string; number?: string; inside?: string[]; url?: string; guessed?: true;
  completion?: { label: string; dates: string[] }; architect?: string[]; contractor?: string[];
  hours?: HoursRow[];
}
/** fetched: the day the Facilities pages were read; hoursUpdated: the hours list's own date line, "Updated April 2026"; hoursFetched: the day that list was read. */
export interface Facts { formatVersion: 1; fetched: string; credits: Credit[]; hoursUpdated: string | null; hoursFetched: string; buildings: Record<string, BuildingFacts | undefined> }

/** Optional: without it a building's panel has its name and floors only, and search finds no building by a unit inside. */
export const loadFacts = (setInside: (by: Record<string, string[] | undefined>) => void, addCredits: (c: Credit[]) => void) =>
  fetch("/building_info.json").then((r) => r.json()).then((facts: Facts) => {
    ui.set({ facts });
    setInside(Object.fromEntries(Object.entries(facts.buildings).map(([b, f]) => [b, f?.inside])));
    addCredits(facts.credits.map((c) => c.what === "Building hours" && facts.hoursUpdated ? { ...c, what: `${c.what} (${facts.hoursUpdated})` } : c));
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
  (dates ??= fetch("/api/dates", { signal: AbortSignal.timeout(3e3) }).then(answered).catch(() => fetch("/academic_dates.json").then(answered)).then((academic: AcademicDates) => (ui.set({ academic }), addCredits(academic.credits), academic))
    .catch((e) => (console.warn("no academic_dates.json", e), (dates = undefined), null)));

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
