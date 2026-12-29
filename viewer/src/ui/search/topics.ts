// What search offers before anything is typed: the topics of the strip on the map and of the grid under the field (Shortcuts.tsx),
// and what fewer people look for, under More. A topic's hue is the same everywhere it shows.
import { Accessibility, Armchair, Award, Banknote, Bike, BriefcaseBusiness, Bus, CalendarCheck, CalendarClock, CalendarDays, Coffee, Droplet, Dumbbell, Footprints, GraduationCap, House, Info, LampDesk, Lightbulb, Megaphone, Microwave, Palette, ScrollText, ShoppingBag, Siren, SquareParking, StickyNote, Theater, Toilet, TrainFront, Trees, Trophy, UserRound, Users, Utensils, Waves, type LucideIcon } from "lucide-react";
import { LITTLE_KNOWN } from "../../map/places/places.ts";
import type { Hue } from "../card/Disc";

/** pins: places, each match on the map at once (ShownPanel); open: a panel, with everything of its kind. title: the list's, when not the label. */
export type Topic = { label: string; icon: LucideIcon; hue: Hue; title?: string } & ({ pins: string } | { open: "nearest" | "dates" | "notices" | "clubs" | "events" | "notes" | "programs" | "awards" | "work" | "courses" | "book" | "staff" });

/** The Study topic's pins, listed best first (ShownPanel). */
export const STUDY = "study";
/** The clubs' panel's pins (clubs/ClubsPanel.tsx). */
export const CLUB = "club";
/** Places with something useful that most people do not know (data/places.json tip). Not in the grid, which is full. */
const LITTLE: Topic = { label: "Little-known", title: "Little-known spots", pins: LITTLE_KNOWN, icon: Lightbulb, hue: "orange" };
export const TOPICS: Topic[] = [
  { label: "Food", pins: "food", icon: Utensils, hue: "orange" },
  { label: "Washrooms", pins: "washroom", icon: Toilet, hue: "purple" },
  { label: "Study", title: "Study spots", pins: STUDY, icon: LampDesk, hue: "purple" },
  { label: "Coffee", pins: "coffee", icon: Coffee, hue: "orange" },
  { label: "Parking", pins: "parking", icon: SquareParking, hue: "gray" },
  { label: "Events", open: "events", icon: CalendarDays, hue: "pink" },
  { label: "Courses", open: "courses", icon: GraduationCap, hue: "blue" },
  { label: "Book a room", open: "book", icon: CalendarCheck, hue: "green" },
  { label: "Nearby", open: "nearest", icon: Footprints, hue: "orange" },
  { label: "Dates", open: "dates", icon: CalendarClock, hue: "red" },
  { label: "Staff", open: "staff", icon: UserRound, hue: "teal" },
];
/** The strip's (Strip.tsx, and index.html while the app loads). Events has its button among the map's controls (LocateMe.tsx): the strip is for finding a place. */
export const PILLS = TOPICS.flatMap((t) => (t.label === "Events" ? [] : t.label === "Coffee" ? [LITTLE, t] : [t]));
/** The first goes above the menu's own Campus section (Shortcuts.tsx). */
export const MORE: [title: string, Topic[]][] = [
  ["Studies", [
    { label: "Programs and degrees", open: "programs", icon: ScrollText, hue: "blue" }, { label: "Scholarships and awards", open: "awards", icon: Award, hue: "pink" },
    { label: "Co-op and internships", open: "work", icon: BriefcaseBusiness, hue: "teal" },
  ]],
  ["University", [{ label: "Notices", open: "notices", icon: Megaphone, hue: "orange" }, { label: "Notes people left", open: "notes", icon: StickyNote, hue: "orange" }]],
  ["Places", [
    LITTLE,
    { label: "Gyms", pins: "gym", icon: Dumbbell, hue: "teal" }, { label: "Swimming", pins: "swimming", icon: Waves, hue: "teal" },
    { label: "Shops", pins: "shop", icon: ShoppingBag, hue: "blue" }, { label: "Student services", pins: "service", icon: Info, hue: "purple" },
    { label: "Student clubs", open: "clubs", icon: Users, hue: "pink" },
    { label: "Residences", pins: "residence", icon: House, hue: "red" }, { label: "Theatres", pins: "theatre", icon: Theater, hue: "pink" },
    { label: "Sports fields", pins: "sports", icon: Trophy, hue: "teal" }, { label: "Public art", pins: "sculpture", icon: Palette, hue: "purple" },
    { label: "Outdoor spots", pins: "outdoors", icon: Trees, hue: "green" },
  ]],
  ["Useful nearby", [
    { label: "Help phones and first aid", pins: "emergency", icon: Siren, hue: "red" }, { label: "Water", pins: "water", icon: Droplet, hue: "cyan" },
    { label: "Microwaves", pins: "microwave", icon: Microwave, hue: "orange" },
    { label: "ATMs", pins: "atm", icon: Banknote, hue: "green" }, { label: "Benches", pins: "bench", icon: Armchair, hue: "green" },
    { label: "Automatic doors", pins: "automatic door", icon: Accessibility, hue: "gray" },
  ]],
  ["Getting here", [
    { label: "CTrain", pins: "ctrain", icon: TrainFront, hue: "red" }, { label: "Bus stops", pins: "bus", icon: Bus, hue: "blue" },
    { label: "Bike racks", pins: "bike rack", icon: Bike, hue: "teal" },
  ]],
];

/** What a list of q's places is called: its topic's name, else what was typed. */
export function titleOf(q: string): string {
  if (q === CLUB) return "Student clubs";
  const t = [...TOPICS, ...MORE.flatMap(([, ts]) => ts)].find((t) => "pins" in t && t.pins === q.trim().toLowerCase());
  return t?.title ?? t?.label ?? q.trim().replace(/^./, (c) => c.toUpperCase());
}
