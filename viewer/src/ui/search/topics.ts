// What search offers before anything is typed: the topics of the strip on the map and of the grid under the field (Shortcuts.tsx),
// and what fewer people look for, under More. A topic's hue is the same everywhere it shows.
import { Accessibility, Armchair, Award, Banknote, Bike, BriefcaseBusiness, Bus, CalendarClock, CalendarDays, CalendarHeart, Coffee, Droplet, Dumbbell, GraduationCap, House, Info, KeyRound, LampDesk, LockKeyhole, MapPin, Megaphone, Microwave, Palette, Printer, ScrollText, ShoppingBag, Siren, SquareParking, StickyNote, Theater, Toilet, TrainFront, Trees, Trophy, UserRound, Users, Utensils, Waves, type LucideIcon } from "lucide-react";
import type { Hue } from "../card/Disc";

/** pins: places, each match on the map at once (ShownPanel); open: a panel, with everything of its kind. title: the list's, when not the label. */
export type Topic = { label: string; icon: LucideIcon; hue: Hue; title?: string } & ({ pins: string } | { open: "nearest" | "dates" | "notices" | "clubs" | "events" | "notes" | "programs" | "awards" | "work" | "mine" | "courses" | "book" | "staff" });

/** The Study topic's pins, listed best first (ShownPanel). */
export const STUDY = "study";
/** The clubs' panel's pins (clubs/ClubsPanel.tsx). */
export const CLUB = "club";
export const TOPICS: Topic[] = [
  { label: "Food", pins: "food", icon: Utensils, hue: "orange" },
  { label: "Washrooms", pins: "washroom", icon: Toilet, hue: "purple" },
  { label: "Study", title: "Study spots", pins: STUDY, icon: LampDesk, hue: "purple" },
  { label: "Coffee", pins: "coffee", icon: Coffee, hue: "orange" },
  { label: "Parking", pins: "parking", icon: SquareParking, hue: "gray" },
  { label: "Events", open: "events", icon: CalendarDays, hue: "pink" },
  { label: "Courses", open: "courses", icon: GraduationCap, hue: "blue" },
  { label: "Book a room", open: "book", icon: KeyRound, hue: "green" },
  { label: "Nearby", open: "nearest", icon: MapPin, hue: "orange" },
  { label: "Dates", open: "dates", icon: CalendarClock, hue: "red" },
  { label: "Staff", open: "staff", icon: UserRound, hue: "teal" },
];
/** The strip's (Strip.tsx, and index.html while the app loads): the places everyone looks for, as many as fit one row. */
export const PILLS = TOPICS.slice(0, 5);
/** The first is the menu's Campus section, which has more of its own (Shortcuts.tsx). */
export const MORE: [title: string, Topic[]][] = [
  ["Campus", [
    { label: "Student clubs", open: "clubs", icon: Users, hue: "pink" },
    { label: "Notices", open: "notices", icon: Megaphone, hue: "orange" }, { label: "Notes people left", open: "notes", icon: StickyNote, hue: "orange" },
  ]],
  ["Studies", [
    { label: "My classes", open: "mine", icon: CalendarHeart, hue: "blue" },
    { label: "Programs and degrees", open: "programs", icon: ScrollText, hue: "blue" }, { label: "Scholarships", open: "awards", icon: Award, hue: "pink" },
    { label: "Co-op and internships", open: "work", icon: BriefcaseBusiness, hue: "teal" },
  ]],
  ["Places", [
    { label: "Gyms", pins: "gym", icon: Dumbbell, hue: "teal" }, { label: "Swimming", pins: "swimming", icon: Waves, hue: "teal" },
    { label: "Shops", pins: "shop", icon: ShoppingBag, hue: "blue" }, { label: "Student services", pins: "service", icon: Info, hue: "purple" },
    { label: "Residences", pins: "residence", icon: House, hue: "red" }, { label: "Theatres", pins: "theatre", icon: Theater, hue: "pink" },
    { label: "Sports fields", pins: "sports", icon: Trophy, hue: "teal" }, { label: "Public art", pins: "sculpture", icon: Palette, hue: "purple" },
    { label: "Outdoor spots", pins: "outdoors", icon: Trees, hue: "green" },
  ]],
  ["Useful nearby", [
    { label: "Help phones and first aid", pins: "emergency", icon: Siren, hue: "red" }, { label: "Water", pins: "water", icon: Droplet, hue: "cyan" },
    { label: "Printers", pins: "printer", icon: Printer, hue: "blue" }, { label: "Lockers", pins: "lockers", icon: LockKeyhole, hue: "teal" }, { label: "Microwaves", pins: "microwave", icon: Microwave, hue: "orange" },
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
