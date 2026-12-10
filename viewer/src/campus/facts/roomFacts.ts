// Words for data/room_facts.json (bake.ts): Astra room types, and the Classroom Search Tool's fields grouped for a room's Details.
// Pure, so it tests under node.

/** One room: Astra type code and capacity, and the Classroom Search Tool record (its fields as the pages give them). */
export interface RoomFacts { type?: string; cap?: number; classroom?: Classroom }
export interface Classroom { url?: string; capacity?: number; roomType?: string; other?: Record<string, string>; [field: string]: unknown }

/** Astra codes whose words are not the code itself; OTHR says nothing, so it shows nothing. */
const TYPES: Record<string, string | null> = {
  CLAS: "Classroom", LCTR: "Lecture theatre", SMNR: "Seminar room", DEPT: "Department room", SPRT: "Sports space",
  EXAM: "Exam space", OTHR: null, CONFERENCE: "Conference room", "STUDIO - MUSIC": "Music studio", "STUDIO - DANCE": "Dance studio",
};

/** "Lecture Theatre" from the Classroom Search Tool, else the Astra type in words ("COMPUTER LAB" -> "Computer lab"). */
export function typeLabel(f: RoomFacts): string | undefined {
  if (f.classroom?.roomType) return f.classroom.roomType;
  const t = f.type?.trim();
  if (!t) return undefined;
  if (t in TYPES) return TYPES[t] ?? undefined;
  return t[0] + t.slice(1).toLowerCase();
}

/** Seats: Astra's capacity, else the Classroom Search Tool's. */
export const capacity = (f: RoomFacts) => f.cap || f.classroom?.capacity || undefined;

/** Field (top level, or "other.x") and its words, by group, in the order a visitor asks. */
const GROUPS: [string, [string, string][]][] = [
  ["Seating", [["deskType", "Desk type"], ["chairType", "Chair type"], ["other.deskCount", "Desks"], ["other.chairCount", "Chairs"],
    ["tiered", "Tiered"], ["other.instructorDeskCount", "Instructor desks"], ["other.smudgeFriendly", "Smudge-friendly"]]],
  ["Teaching", [["podium", "Podium"], ["other.projectorCount", "Projectors"], ["other.projectorScreenCount", "Projector screens"],
    ["other.dualProjection", "Dual projection"], ["other.coordinationCartsTvsCount", "TV carts"], ["other.whiteboardCount", "Whiteboards"],
    ["other.blackboardCount", "Blackboards"], ["other.bulletinBoardsCount", "Bulletin boards"],
    ["other.independentControlOfBlackboardWhiteboardLights", "Separate board lights"],
    ["other.microphoneToPublicAddressSystem", "Microphone to speakers"],
    ["other.microphoneToComputerForTeamsZoomRecording", "Microphone for Teams, Zoom or recording"], ["other.speakers", "Speakers"],
    ["other.instructorCameraBack", "Camera on the instructor"]]],
  ["Room", [["other.windows", "Windows"], ["other.windowCoveringS", "Window coverings"], ["other.windowCoveringSSwitch", "Window covering switch"],
    ["other.dimmableSceneLightingSwitch", "Dimmable lights"], ["other.wallClocks", "Wall clock"], ["other.wallMountedOrDeskPhones", "Phone"],
    ["other.fireAlarms", "Fire alarm"], ["category", "Booking"]]],
  ["Access", [["other.elevatorAccess", "Elevator access"], ["other.entranceExitDoorsCount", "Doors"], ["other.doubleWideDoors", "Double-wide doors"],
    ["other.buttonOrAutoDoorOpen", "Door opener"], ["other.electronicButtonAccessToOpenDoors", "Door button"], ["other.stairs", "Stairs"],
    ["other.ramp", "Ramp"], ["other.wheelchairAccessToFront", "Wheelchair access, front"], ["other.wheelchairAccessToBack", "Wheelchair access, back"],
    ["other.wheelchairFriendlySeatingFront", "Wheelchair seating, front"], ["other.wheelchairFriendlySeatingBack", "Wheelchair seating, back"],
    ["other.accessibleDeskLocations", "Accessible desks"], ["other.locationOfAccessibleDesks", "Where the accessible desks are"]]],
];
/** Shown elsewhere (title, type line, link) or derived by the scraper. */
const SKIP = new Set(["room", "url", "building", "buildingCode", "capacity", "roomType", "other.roomNumber", "other.campus"]);
const words = (k: string) => k.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/^./, (c) => c.toUpperCase());

/** Details rows by group; a field the pages add later lands in "Other" in plain words, so none is dropped. */
export function classroomRows(c: Classroom): [string, [string, string][]][] {
  const value = (k: string) => (k.startsWith("other.") ? c.other?.[k.slice(6)] : c[k]);
  const say = (v: unknown) => (typeof v === "boolean" ? (v ? "Yes" : "No") : v == null ? "" : String(v).trim());
  const known = new Set(GROUPS.flatMap(([, fs]) => fs.map(([k]) => k)));
  const rest = [...Object.keys(c).filter((k) => k !== "other" && !k.endsWith("Norm")), ...Object.keys(c.other ?? {}).map((k) => "other." + k)]
    .filter((k) => !known.has(k) && !SKIP.has(k)).map((k): [string, string] => [k, words(k.replace("other.", ""))]);
  return [...GROUPS, ["Other", rest] as [string, [string, string][]]]
    .map(([g, fs]): [string, [string, string][]] => [g, fs.map(([k, label]): [string, string] => [label, say(value(k))]).filter(([, v]) => v)])
    .filter(([, rows]) => rows.length);
}
