// The shortcuts under the empty search field: what most people look for as buttons, everything else search finds under More.
import { Button } from "@astryxdesign/core/Button";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { HStack } from "@astryxdesign/core/HStack";
import { Accessibility, Armchair, Banknote, Bike, Bus, CalendarCheck, CalendarClock, CalendarDays, ChartNoAxesColumn, Coffee, Droplet, Dumbbell, Ellipsis, Footprints, Gauge, GraduationCap, House, Info, LampDesk, Microwave, Palette, ShoppingBag, Siren, SquareParking, Theater, Toilet, TrainFront, Trees, Trophy, UserRound, Utensils, Waves } from "lucide-react";
import { size } from "../Header";

/** A panel picked in More's menu: the menu gives the focus back to its button, which would keep the shortcuts open over the panel. */
const then = (open: () => void) => () => {
  open();
  requestAnimationFrame(() => document.querySelector<HTMLElement>(".ui-chips :focus")?.blur());
};

type Search = [label: string, q: string, icon: typeof Bus];
/** "staff " ends in a space: a name or a unit is typed on after it. */
const FIRST: Search[] = [["Food", "food", Utensils], ["Washrooms", "washroom", Toilet], ["Parking", "parking", SquareParking], ["Events", "events", CalendarDays], ["Courses", "courses", GraduationCap], ["Book a room", "bookable", CalendarCheck], ["Staff", "staff ", UserRound]];
const MORE: [title: string, Search[]][] = [
  ["Places", [["Study spots", "study", LampDesk], ["Coffee", "coffee", Coffee], ["Gyms", "gym", Dumbbell], ["Swimming", "swimming", Waves], ["Shops", "shop", ShoppingBag], ["Student services", "service", Info],
    ["Residences", "residence", House], ["Theatres", "theatre", Theater], ["Sports fields", "sports", Trophy], ["Public art", "sculpture", Palette], ["Outdoor spots", "outdoors", Trees]]],
  ["Useful nearby", [["Help phones and first aid", "emergency", Siren], ["Water", "water", Droplet], ["Microwaves", "microwave", Microwave], ["ATMs", "atm", Banknote], ["Benches", "bench", Armchair], ["Automatic doors", "automatic door", Accessibility]]],
  ["Getting here", [["CTrain", "ctrain", TrainFront], ["Bus stops", "bus", Bus], ["Bike racks", "bike rack", Bike]]],
];

/** onRoute: a route is shown, whose panel stays over Nearby's, Dates' and How busy's. */
export function Shortcuts({ onRoute, onSearch, onNearest, onDates, onPulse, onNumbers }: { onRoute: boolean; onSearch: (q: string) => void; onNearest: () => void; onDates: () => void; onPulse: () => void; onNumbers: () => void }) {
  const menu = ([label, q, Icon]: Search) => ({ label, icon: <Icon size={16} />, onClick: () => onSearch(q) });
  return (
    // shown while the field or one of these has focus (ui-focus, SearchBar.tsx); mouse down keeps the field's, so a click lands before they hide
    <HStack gap={1} padding={1} wrap="wrap" className="ui-chips" onMouseDown={(e) => e.preventDefault()}>
      {/* not a search: the nearest by the walk (NearestPanel) */}
      {!onRoute && <Button size={size} label="Nearby" icon={<Footprints size={16} />} onClick={onNearest} />}
      {FIRST.map(([label, q, Icon]) => <Button key={label} size={size} label={label} icon={<Icon size={16} />} onClick={() => onSearch(q)} />)}
      {!onRoute && <Button size={size} label="Dates" icon={<CalendarClock size={16} />} onClick={onDates} />}
      <DropdownMenu button={{ label: "More", size, icon: <Ellipsis size={16} /> }} hasChevron={false} menuWidth={240} alignment="end"
        items={[
          { type: "section", title: "Campus", items: [
            // how busy campus is through the day (PulsePanel)
            ...(onRoute ? [] : [{ label: "How busy?", icon: <Gauge size={16} />, onClick: then(onPulse) }]),
            { label: "Campus in numbers", icon: <ChartNoAxesColumn size={16} />, onClick: then(onNumbers) },
          ] },
          ...MORE.map(([title, searches]) => ({ type: "section" as const, title, items: searches.map(menu) })),
        ]} />
    </HStack>
  );
}
