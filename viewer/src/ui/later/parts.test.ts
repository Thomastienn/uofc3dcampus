import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

/** The screen of scripts/first-look.mjs each part is seen on. */
const SCREEN: Record<string, string> = {
  Shortcuts: "search-empty", Found: "search-coffee", ShownPanel: "find-food", BuildingPanel: "building-MS", PlacePanel: "room-class", CardMenu: "card-menu", DirectionsPanel: "directions",
  RoutePanel: "route", NearestPanel: "nearby", MapModes: "layers", MapLegend: "mode-busy", SettingsScreen: "settings", ExplorerHUD: "explore-in", DatesPanel: "dates", NoticesPanel: "notices",
  EventsPanel: "events", NotesPanel: "notes", ClubsPanel: "clubs", CoursePanel: "course", DegreePanel: "degree", ProgramsPanel: "programs", AwardsPanel: "awards", WorkPanel: "work",
  ClassesPanel: "classes", PulsePanel: "busy", CoursesPanel: "courses", BookPanel: "book", DirectoryPanel: "staff", NumbersPanel: "numbers", WhereToPark: "park-near", ReachPanel: "reach",
  YearNote: "year", MeetAsk: "meet", ReportDialog: "report",
};
/** On no picture: what holds or stands beside the others, and what needs a day, a person or a second phone that a picture cannot count on. */
const NONE = ["BottomSheet", "FloorSwitcher", "WarningPill", "CampusList", "InstallCard", "Switching", "EventPanel", "StaffPanel", "MeetPanel", "MeetChip", "OsmPanel", "OsmNote", "SheetPanel", "DevPanel"];

test("every part of the overlay has a limit of words for its first look", () => {
  const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8"), most = JSON.parse(read("../../../scripts/first-look.json"));
  const parts = [...read("parts.ts").matchAll(/^export const (\w+)/gm)].map((m) => m[1]);
  assert.deepEqual(parts.filter((p) => !NONE.includes(p) && !most[SCREEN[p]]), [], "add its screen to scripts/first-look.mjs, its limit to first-look.json, and its name here");
});
